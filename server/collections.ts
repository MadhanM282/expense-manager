export const SYNC_COLLECTIONS = [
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

export type SyncCollection = (typeof SYNC_COLLECTIONS)[number]

export function isSyncCollection(value: string): value is SyncCollection {
  return (SYNC_COLLECTIONS as readonly string[]).includes(value)
}
