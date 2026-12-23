import { roundMoney } from './money'

export type BudgetStatus = 'ok' | 'warning' | 'over'

export interface BudgetProgress {
  spent: number
  limit: number
  remaining: number
  ratio: number
  percent: number
  status: BudgetStatus
}

export function budgetProgress(spent: number, limit: number, warningAt = 0.8): BudgetProgress {
  const safeSpent = roundMoney(Math.max(0, spent))
  const safeLimit = roundMoney(Math.max(0, limit))
  const remaining = roundMoney(safeLimit - safeSpent)
  const ratio = safeLimit <= 0 ? (safeSpent > 0 ? 1 : 0) : safeSpent / safeLimit
  const percent = Math.round(ratio * 1000) / 10
  let status: BudgetStatus = 'ok'
  if (safeLimit <= 0 && safeSpent > 0) status = 'over'
  else if (ratio >= 1) status = 'over'
  else if (ratio >= warningAt) status = 'warning'
  return { spent: safeSpent, limit: safeLimit, remaining, ratio, percent, status }
}

export function sumByCategory<T extends { category: string; amount: number }>(
  rows: T[],
): Record<string, number> {
  const totals: Record<string, number> = {}
  for (const row of rows) {
    totals[row.category] = roundMoney((totals[row.category] ?? 0) + row.amount)
  }
  return totals
}
