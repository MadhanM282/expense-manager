import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, ensureSyncState } from '../db/database'
import type { SyncState } from '../db/syncTables'
import {
  deleteAccount,
  fetchCloudStatus,
  getSessionUser,
  signOut,
  type CloudStatus,
  type SessionUser,
} from '../lib/cloud/api'
import { hardClearLedger } from '../db/database'
import { prepareLoginSync, setSyncUser, startSyncLoop, stopSyncLoop, syncNow } from '../lib/sync/engine'

interface CloudContextValue {
  ready: boolean
  status: CloudStatus
  user: SessionUser | null
  sync: SyncState
  refreshSession: () => Promise<SessionUser | null>
  afterAuth: () => Promise<'merge' | 'ready' | 'local'>
  logout: () => Promise<void>
  removeAccount: () => Promise<void>
  syncNow: () => Promise<void>
}

const CloudContext = createContext<CloudContextValue | null>(null)

const LOCAL_STATUS: CloudStatus = {
  configured: false,
  google: false,
  email: false,
  reason: 'Cloud sync is not configured.',
}

export function CloudProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState<CloudStatus>(LOCAL_STATUS)
  const [user, setUser] = useState<SessionUser | null>(null)
  const sync = useLiveQuery(() => db.syncState.get('state'), [])

  useEffect(() => {
    void (async () => {
      await ensureSyncState()
      const nextStatus = await fetchCloudStatus()
      setStatus(nextStatus)
      if (!nextStatus.configured) {
        await db.syncState.update('state', { status: 'local-only' })
        setReady(true)
        return
      }
      const session = await getSessionUser()
      setUser(session)
      if (session) {
        const next = await prepareLoginSync(session.id)
        if (next === 'ready') startSyncLoop(session.id)
      }
      setReady(true)
    })()
    return () => stopSyncLoop()
  }, [])

  const value = useMemo<CloudContextValue>(
    () => ({
      ready,
      status,
      user,
      sync: sync ?? {
        id: 'state',
        cursor: '',
        lastSyncedAt: null,
        lastError: null,
        status: status.configured ? 'idle' : 'local-only',
        userId: user?.id ?? null,
        mergePending: false,
      },
      refreshSession: async () => {
        const session = await getSessionUser()
        setUser(session)
        return session
      },
      afterAuth: async () => {
        if (!status.configured) return 'local'
        const session = await getSessionUser()
        setUser(session)
        if (!session) return 'local'
        const next = await prepareLoginSync(session.id)
        if (next === 'ready') startSyncLoop(session.id)
        return next
      },
      logout: async () => {
        await signOut()
        stopSyncLoop()
        setSyncUser(null)
        setUser(null)
      },
      removeAccount: async () => {
        await deleteAccount()
        await hardClearLedger()
        stopSyncLoop()
        setSyncUser(null)
        setUser(null)
        await db.syncState.put({
          id: 'state',
          cursor: '',
          lastSyncedAt: null,
          lastError: null,
          status: 'idle',
          userId: null,
          mergePending: false,
        })
      },
      syncNow: async () => {
        await syncNow()
      },
    }),
    [ready, status, user, sync],
  )

  return <CloudContext.Provider value={value}>{children}</CloudContext.Provider>
}

export function useCloud(): CloudContextValue {
  const value = useContext(CloudContext)
  if (!value) throw new Error('useCloud must be used within CloudProvider')
  return value
}
