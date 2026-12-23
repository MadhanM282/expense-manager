import Dexie, { type Table } from 'dexie'
import { notifyLocalWrite } from '../lib/sync/bus'
import { LEDGER_TABLES, type LedgerTable, type SyncOutboxItem, type SyncState } from './syncTables'
import type {
  Asset,
  Bill,
  Budget,
  CardPayment,
  Contribution,
  CreditCard,
  DismissedAlert,
  Expense,
  Income,
  Loan,
  LoanPayment,
  RecurringIncome,
  SavingsGoal,
  Settings,
  Tag,
} from './types'
import { DEFAULT_SETTINGS } from './types'

const STORE_SCHEMA = {
  settings: 'id',
  tags: 'id, name',
  incomes: 'id, date, category, source',
  recurringIncomes: 'id, nextDate, active',
  expenses: 'id, date, category, paymentMethod, merchant, cardId',
  bills: 'id, nextDueDate, active',
  cards: 'id, name',
  cardPayments: 'id, cardId, date',
  goals: 'id, kind',
  contributions: 'id, goalId, date',
  budgets: 'id, month, category',
  loans: 'id, nextDueDate',
  loanPayments: 'id, loanId, date',
  assets: 'id, type',
  dismissedAlerts: 'id',
} as const

let remoteApplyDepth = 0

export function beginRemoteApply(): void {
  remoteApplyDepth += 1
}

export function endRemoteApply(): void {
  remoteApplyDepth = Math.max(0, remoteApplyDepth - 1)
}

export function isRemoteApply(): boolean {
  return remoteApplyDepth > 0
}

export async function withRemoteApply<T>(work: () => Promise<T>): Promise<T> {
  beginRemoteApply()
  try {
    return await work()
  } finally {
    endRemoteApply()
  }
}

export class KhataDB extends Dexie {
  settings!: Table<Settings, string>
  tags!: Table<Tag, string>
  incomes!: Table<Income, string>
  recurringIncomes!: Table<RecurringIncome, string>
  expenses!: Table<Expense, string>
  bills!: Table<Bill, string>
  cards!: Table<CreditCard, string>
  cardPayments!: Table<CardPayment, string>
  goals!: Table<SavingsGoal, string>
  contributions!: Table<Contribution, string>
  budgets!: Table<Budget, string>
  loans!: Table<Loan, string>
  loanPayments!: Table<LoanPayment, string>
  assets!: Table<Asset, string>
  dismissedAlerts!: Table<DismissedAlert, string>
  syncOutbox!: Table<SyncOutboxItem, string>
  syncState!: Table<SyncState, string>

  constructor() {
    super('khata-finance')
    this.version(1).stores(STORE_SCHEMA)
    this.version(2)
      .stores({
        ...STORE_SCHEMA,
        syncOutbox: 'key, collection',
        syncState: 'id',
      })
      .upgrade(async (tx) => {
        const now = new Date().toISOString()
        for (const name of LEDGER_TABLES) {
          await tx
            .table(name)
            .toCollection()
            .modify((row: { updatedAt?: string; deletedAt?: string | null }) => {
              if (!row.updatedAt) row.updatedAt = now
              if (row.deletedAt === undefined) row.deletedAt = null
            })
        }
      })
    this.on('ready', () => attachSyncHooks(this))
  }
}

function hookLedgerTable<T extends { id: string; updatedAt?: string; deletedAt?: string | null }>(
  table: Table<T, string>,
  name: LedgerTable,
): void {
  table.hook('creating', function (primKey, obj) {
    const now = new Date().toISOString()
    if (!obj.updatedAt) obj.updatedAt = now
    if (obj.deletedAt === undefined) obj.deletedAt = null
    if (isRemoteApply()) return
    this.onsuccess = (generatedKey) => {
      const recordId = String(generatedKey ?? primKey ?? obj.id ?? '')
      if (!recordId) return
      void Dexie.ignoreTransaction(() =>
        db.syncOutbox.put({
          key: `${name}:${recordId}`,
          collection: name,
          recordId,
        }),
      ).catch(() => undefined)
      notifyLocalWrite()
    }
  })
  table.hook('updating', function (mods, primKey) {
    if (isRemoteApply()) return
    this.onsuccess = () => {
      void Dexie.ignoreTransaction(() =>
        db.syncOutbox.put({
          key: `${name}:${String(primKey)}`,
          collection: name,
          recordId: String(primKey),
        }),
      ).catch(() => undefined)
      notifyLocalWrite()
    }
    return { ...mods, updatedAt: new Date().toISOString() }
  })
}

function attachSyncHooks(database: KhataDB): void {
  hookLedgerTable(database.settings, 'settings')
  hookLedgerTable(database.tags, 'tags')
  hookLedgerTable(database.incomes, 'incomes')
  hookLedgerTable(database.recurringIncomes, 'recurringIncomes')
  hookLedgerTable(database.expenses, 'expenses')
  hookLedgerTable(database.bills, 'bills')
  hookLedgerTable(database.cards, 'cards')
  hookLedgerTable(database.cardPayments, 'cardPayments')
  hookLedgerTable(database.goals, 'goals')
  hookLedgerTable(database.contributions, 'contributions')
  hookLedgerTable(database.budgets, 'budgets')
  hookLedgerTable(database.loans, 'loans')
  hookLedgerTable(database.loanPayments, 'loanPayments')
  hookLedgerTable(database.assets, 'assets')
  hookLedgerTable(database.dismissedAlerts, 'dismissedAlerts')
}

export const db = new KhataDB()

export function isLive<T extends { deletedAt?: string | null }>(row: T): boolean {
  return !row.deletedAt
}

export async function ensureSettings(): Promise<Settings> {
  const existing = await db.settings.get('app')
  if (existing) return existing
  await db.settings.put(DEFAULT_SETTINGS)
  return DEFAULT_SETTINGS
}

export async function ensureSyncState(): Promise<SyncState> {
  const existing = await db.syncState.get('state')
  if (existing) return existing
  const initial: SyncState = {
    id: 'state',
    cursor: '',
    lastSyncedAt: null,
    lastError: null,
    status: 'local-only',
    userId: null,
    mergePending: false,
  }
  await db.syncState.put(initial)
  return initial
}

export async function softDelete(table: LedgerTable, id: string): Promise<void> {
  const now = new Date().toISOString()
  await db.table(table).update(id, { deletedAt: now, updatedAt: now })
}

export async function tombstoneLiveRecords(): Promise<void> {
  const now = new Date().toISOString()
  await db.transaction('rw', [...LEDGER_TABLES.map((name) => db.table(name)), db.syncOutbox], async () => {
    for (const name of LEDGER_TABLES) {
      if (name === 'settings') continue
      await db
        .table(name)
        .toCollection()
        .modify((row: { id: string; deletedAt?: string | null; updatedAt?: string }) => {
          if (row.deletedAt) return
          row.deletedAt = now
          row.updatedAt = now
        })
    }
  })
}

export async function hardClearLedger(): Promise<void> {
  await withRemoteApply(async () => {
    await db.transaction(
      'rw',
      [...LEDGER_TABLES.map((name) => db.table(name)), db.syncOutbox],
      async () => {
        await Promise.all(LEDGER_TABLES.filter((name) => name !== 'settings').map((name) => db.table(name).clear()))
        await db.syncOutbox.clear()
        const settings = (await db.settings.get('app')) ?? DEFAULT_SETTINGS
        await db.settings.put({
          ...DEFAULT_SETTINGS,
          pinEnabled: settings.pinEnabled,
          pinSalt: settings.pinSalt,
          pinHash: settings.pinHash,
          theme: settings.theme,
          onboardingComplete: true,
        })
      },
    )
  })
}

export async function hasLocalLedgerData(): Promise<boolean> {
  const tables: LedgerTable[] = [
    'tags',
    'incomes',
    'recurringIncomes',
    'expenses',
    'bills',
    'cards',
    'cardPayments',
    'goals',
    'contributions',
    'budgets',
    'loans',
    'loanPayments',
    'assets',
  ]
  for (const name of tables) {
    const count = await db.table(name).filter((row: { deletedAt?: string | null }) => !row.deletedAt).count()
    if (count > 0) return true
  }
  const settings = await db.settings.get('app')
  return Boolean(settings?.demoLoaded)
}

export interface BackupPayload {
  version: 1
  exportedAt: string
  settings: Settings[]
  tags: Tag[]
  incomes: Income[]
  recurringIncomes: RecurringIncome[]
  expenses: Expense[]
  bills: Bill[]
  cards: CreditCard[]
  cardPayments: CardPayment[]
  goals: SavingsGoal[]
  contributions: Contribution[]
  budgets: Budget[]
  loans: Loan[]
  loanPayments: LoanPayment[]
  assets: Asset[]
  dismissedAlerts: DismissedAlert[]
}

async function liveRows<T extends { deletedAt?: string | null }>(table: Table<T, string>): Promise<T[]> {
  return table.filter((row) => !row.deletedAt).toArray()
}

export async function exportBackup(): Promise<BackupPayload> {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: await db.settings.toArray(),
    tags: await liveRows(db.tags),
    incomes: await liveRows(db.incomes),
    recurringIncomes: await liveRows(db.recurringIncomes),
    expenses: await liveRows(db.expenses),
    bills: await liveRows(db.bills),
    cards: await liveRows(db.cards),
    cardPayments: await liveRows(db.cardPayments),
    goals: await liveRows(db.goals),
    contributions: await liveRows(db.contributions),
    budgets: await liveRows(db.budgets),
    loans: await liveRows(db.loans),
    loanPayments: await liveRows(db.loanPayments),
    assets: await liveRows(db.assets),
    dismissedAlerts: await liveRows(db.dismissedAlerts),
  }
}

export async function importBackup(payload: BackupPayload): Promise<void> {
  if (payload.version !== 1) {
    throw new Error('Unsupported backup version')
  }
  await tombstoneLiveRecords()
  const now = new Date().toISOString()
  const stamp = <T extends object>(row: T) => ({ ...row, updatedAt: now, deletedAt: null })
  await db.transaction(
    'rw',
    LEDGER_TABLES.map((name) => db.table(name)),
    async () => {
      await db.settings.put(stamp(payload.settings[0] ?? DEFAULT_SETTINGS))
      await db.tags.bulkPut((payload.tags ?? []).map(stamp))
      await db.incomes.bulkPut((payload.incomes ?? []).map(stamp))
      await db.recurringIncomes.bulkPut((payload.recurringIncomes ?? []).map(stamp))
      await db.expenses.bulkPut((payload.expenses ?? []).map(stamp))
      await db.bills.bulkPut((payload.bills ?? []).map(stamp))
      await db.cards.bulkPut((payload.cards ?? []).map(stamp))
      await db.cardPayments.bulkPut((payload.cardPayments ?? []).map(stamp))
      await db.goals.bulkPut((payload.goals ?? []).map(stamp))
      await db.contributions.bulkPut((payload.contributions ?? []).map(stamp))
      await db.budgets.bulkPut((payload.budgets ?? []).map(stamp))
      await db.loans.bulkPut((payload.loans ?? []).map(stamp))
      await db.loanPayments.bulkPut((payload.loanPayments ?? []).map(stamp))
      await db.assets.bulkPut((payload.assets ?? []).map(stamp))
      await db.dismissedAlerts.bulkPut((payload.dismissedAlerts ?? []).map(stamp))
    },
  )
}

export async function clearAllData(): Promise<void> {
  await tombstoneLiveRecords()
  const settings = (await db.settings.get('app')) ?? DEFAULT_SETTINGS
  await db.settings.put({
    ...DEFAULT_SETTINGS,
    pinEnabled: settings.pinEnabled,
    pinSalt: settings.pinSalt,
    pinHash: settings.pinHash,
    theme: settings.theme,
    onboardingComplete: true,
    updatedAt: new Date().toISOString(),
  })
}
