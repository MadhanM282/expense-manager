export const LEDGER_TABLES = [
  'settings',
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
  'dismissedAlerts',
] as const

export type LedgerTable = (typeof LEDGER_TABLES)[number]

export interface SyncOutboxItem {
  key: string
  collection: LedgerTable
  recordId: string
}

export interface SyncState {
  id: 'state'
  cursor: string
  lastSyncedAt: string | null
  lastError: string | null
  status: 'idle' | 'syncing' | 'offline' | 'error' | 'local-only'
  userId: string | null
  mergePending: boolean
}
