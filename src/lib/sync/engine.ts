import {
  db,
  ensureSyncState,
  hardClearLedger,
  hasLocalLedgerData,
  withRemoteApply,
} from '../../db/database'
import { LEDGER_TABLES, type LedgerTable } from '../../db/syncTables'
import type { Settings } from '../../db/types'
import { onLocalWrite } from './bus'
import { shouldApplyRemote } from './merge'

export interface RemoteRecord {
  collection: string
  recordId: string
  data: Record<string, unknown>
  updatedAt: string
  deletedAt?: string | null
}

let running = false
let timer: number | null = null
let currentUserId: string | null = null
let tick: (() => void) | null = null
let unsubscribe: (() => void) | null = null

function stripPin(settings: Settings): Record<string, unknown> {
  const { pinEnabled: _pinEnabled, pinSalt: _pinSalt, pinHash: _pinHash, ...rest } = settings
  return rest
}

async function readLocalRecord(collection: LedgerTable, recordId: string): Promise<RemoteRecord | null> {
  const row = (await db.table(collection).get(recordId)) as Record<string, unknown> | undefined
  if (!row) return null
  const data = collection === 'settings' ? stripPin(row as unknown as Settings) : { ...row }
  delete data.updatedAt
  delete data.deletedAt
  return {
    collection,
    recordId,
    data,
    updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : new Date().toISOString(),
    deletedAt: typeof row.deletedAt === 'string' ? row.deletedAt : null,
  }
}

async function collectPushBatch(allLocal: boolean): Promise<RemoteRecord[]> {
  if (allLocal) {
    const records: RemoteRecord[] = []
    for (const collection of LEDGER_TABLES) {
      const rows = await db.table(collection).toArray()
      for (const row of rows as { id: string }[]) {
        const record = await readLocalRecord(collection, row.id)
        if (record) records.push(record)
      }
    }
    return records
  }
  const queued = await db.syncOutbox.toArray()
  const records: RemoteRecord[] = []
  const seen = new Set<string>()
  for (const item of queued) {
    const record = await readLocalRecord(item.collection, item.recordId)
    if (record) {
      records.push(record)
      seen.add(`${item.collection}:${item.recordId}`)
    }
  }
  const state = await ensureSyncState()
  const since = state.lastSyncedAt ?? ''
  for (const collection of LEDGER_TABLES) {
    const rows = (await db.table(collection).toArray()) as { id: string; updatedAt?: string }[]
    for (const row of rows) {
      const key = `${collection}:${row.id}`
      if (seen.has(key)) continue
      if (!since || (row.updatedAt && row.updatedAt > since)) {
        const record = await readLocalRecord(collection, row.id)
        if (record) {
          records.push(record)
          seen.add(key)
        }
      }
    }
  }
  return records
}

async function applyRemoteRecords(records: RemoteRecord[]): Promise<void> {
  await withRemoteApply(async () => {
    for (const remote of records) {
      if (!LEDGER_TABLES.includes(remote.collection as LedgerTable)) continue
      const collection = remote.collection as LedgerTable
      const local = (await db.table(collection).get(remote.recordId)) as
        | { updatedAt?: string; pinEnabled?: boolean; pinSalt?: string | null; pinHash?: string | null }
        | undefined
      if (!shouldApplyRemote(local, remote)) continue
      const next = {
        ...remote.data,
        id: remote.recordId,
        updatedAt: remote.updatedAt,
        deletedAt: remote.deletedAt ?? null,
      }
      if (collection === 'settings') {
        const current = (await db.settings.get('app')) ?? undefined
        await db.settings.put({
          ...(next as unknown as Settings),
          id: 'app',
          pinEnabled: current?.pinEnabled ?? false,
          pinSalt: current?.pinSalt ?? null,
          pinHash: current?.pinHash ?? null,
        })
        continue
      }
      await db.table(collection).put(next)
    }
  })
}

async function setSyncState(patch: Partial<Awaited<ReturnType<typeof ensureSyncState>>>): Promise<void> {
  const current = await ensureSyncState()
  await db.syncState.put({ ...current, ...patch, id: 'state' })
}

export async function pullSince(cursor: string): Promise<string> {
  let nextCursor = cursor
  for (let page = 0; page < 20; page += 1) {
    const query = nextCursor ? `?since=${encodeURIComponent(nextCursor)}` : ''
    const response = await fetch(`/api/sync/pull${query}`, { credentials: 'include' })
    if (!response.ok) throw new Error('Could not pull cloud changes.')
    const body = (await response.json()) as { records: RemoteRecord[]; cursor: string }
    await applyRemoteRecords(body.records ?? [])
    if (!body.records?.length || body.cursor === nextCursor) {
      nextCursor = body.cursor || nextCursor
      break
    }
    nextCursor = body.cursor
  }
  return nextCursor
}

export async function pushLocal(allLocal = false): Promise<void> {
  const records = await collectPushBatch(allLocal)
  for (let index = 0; index < records.length; index += 400) {
    const chunk = records.slice(index, index + 400)
    if (!chunk.length) continue
    const response = await fetch('/api/sync/push', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ records: chunk }),
    })
    if (!response.ok) throw new Error('Could not push local changes.')
    const body = (await response.json()) as { accepted: string[]; conflicts: RemoteRecord[] }
    if (body.conflicts?.length) await applyRemoteRecords(body.conflicts)
    const accepted = new Set(body.accepted ?? [])
    const conflictKeys = new Set((body.conflicts ?? []).map((row) => `${row.collection}:${row.recordId}`))
    await db.syncOutbox.bulkDelete(
      chunk
        .map((row) => `${row.collection}:${row.recordId}`)
        .filter((key) => accepted.has(key) || conflictKeys.has(key)),
    )
  }
}

export async function syncNow(options?: { allLocal?: boolean }): Promise<void> {
  if (!currentUserId) return
  if (!navigator.onLine) {
    await setSyncState({ status: 'offline', lastError: null })
    return
  }
  if (running) return
  running = true
  await setSyncState({ status: 'syncing', lastError: null })
  try {
    await pushLocal(options?.allLocal)
    const state = await ensureSyncState()
    const cursor = await pullSince(state.cursor)
    await setSyncState({
      cursor,
      lastSyncedAt: new Date().toISOString(),
      status: 'idle',
      lastError: null,
      userId: currentUserId,
      mergePending: false,
    })
  } catch (error) {
    await setSyncState({
      status: navigator.onLine ? 'error' : 'offline',
      lastError: error instanceof Error ? error.message : 'Sync failed.',
    })
  } finally {
    running = false
  }
}

export async function prepareLoginSync(userId: string): Promise<'merge' | 'ready'> {
  currentUserId = userId
  const state = await ensureSyncState()
  const localData = await hasLocalLedgerData()
  if (state.userId === userId && !state.mergePending) {
    await syncNow()
    return 'ready'
  }
  if (localData) {
    await setSyncState({ mergePending: true, userId: state.userId })
    return 'merge'
  }
  await hardClearLedger()
  await setSyncState({ cursor: '', userId, mergePending: false })
  await syncNow()
  return 'ready'
}

export async function resolveMerge(choice: 'merge' | 'upload' | 'cloud', userId: string): Promise<void> {
  currentUserId = userId
  if (choice === 'cloud') {
    await hardClearLedger()
    await setSyncState({ cursor: '', userId, mergePending: false })
    await syncNow()
    return
  }
  if (choice === 'upload') {
    const now = new Date().toISOString()
    await withRemoteApply(async () => {
      for (const collection of LEDGER_TABLES) {
        await db
          .table(collection)
          .toCollection()
          .modify((row: { updatedAt?: string }) => {
            row.updatedAt = now
          })
      }
    })
  }
  await setSyncState({ cursor: '', userId, mergePending: false })
  await syncNow({ allLocal: true })
}

export function startSyncLoop(userId: string): void {
  currentUserId = userId
  stopSyncLoop()
  tick = () => {
    void syncNow()
  }
  timer = window.setInterval(tick, 20_000)
  window.addEventListener('online', tick)
  window.addEventListener('focus', tick)
  unsubscribe = onLocalWrite(() => {
    window.setTimeout(() => tick?.(), 400)
  })
}

export function stopSyncLoop(): void {
  if (timer) window.clearInterval(timer)
  timer = null
  if (tick) {
    window.removeEventListener('online', tick)
    window.removeEventListener('focus', tick)
  }
  tick = null
  unsubscribe?.()
  unsubscribe = null
}

export function setSyncUser(userId: string | null): void {
  currentUserId = userId
  if (!userId) stopSyncLoop()
}
