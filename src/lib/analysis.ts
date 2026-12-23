import type { Expense } from '../db/types'
import { WEEKDAY_LABELS, monthKey, shiftMonth, weekdayIndex } from './dates'
import { roundMoney } from './money'
import { sumByCategory } from './budgets'

export interface NamedTotal {
  name: string
  amount: number
  count: number
}

export interface Spike {
  date: string
  amount: number
  average: number
}

export function topBy(
  expenses: Expense[],
  key: 'category' | 'merchant',
  limit = 5,
): NamedTotal[] {
  const map = new Map<string, NamedTotal>()
  for (const expense of expenses) {
    const name = (key === 'merchant' ? expense.merchant : expense.category).trim() || 'Unspecified'
    const current = map.get(name) ?? { name, amount: 0, count: 0 }
    current.amount = roundMoney(current.amount + expense.amount)
    current.count += 1
    map.set(name, current)
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount).slice(0, limit)
}

export function dailyAverage(expenses: Expense[], daysElapsed: number): number {
  if (daysElapsed <= 0) return 0
  const total = expenses.reduce((sum, row) => sum + row.amount, 0)
  return roundMoney(total / daysElapsed)
}

export function spendingByWeekday(expenses: Expense[]): { day: string; amount: number }[] {
  const totals = Array.from({ length: 7 }, () => 0)
  for (const expense of expenses) {
    totals[weekdayIndex(expense.date)] += expense.amount
  }
  return WEEKDAY_LABELS.map((day, index) => ({ day, amount: roundMoney(totals[index]) }))
}

export function categoryTrends(
  expenses: Expense[],
  month: string,
  months = 6,
): { month: string; totals: Record<string, number> }[] {
  const keys = Array.from({ length: months }, (_, index) => shiftMonth(month, index - (months - 1)))
  return keys.map((key) => ({
    month: key,
    totals: sumByCategory(expenses.filter((row) => monthKey(row.date) === key)),
  }))
}

export function unusualSpikes(expenses: Expense[], threshold = 2): Spike[] {
  const byDay = new Map<string, number>()
  for (const expense of expenses) {
    byDay.set(expense.date, roundMoney((byDay.get(expense.date) ?? 0) + expense.amount))
  }
  const days = [...byDay.entries()]
  if (days.length < 3) return []
  const average = days.reduce((sum, [, amount]) => sum + amount, 0) / days.length
  return days
    .filter(([, amount]) => amount >= average * threshold && amount > 0)
    .map(([date, amount]) => ({ date, amount, average: roundMoney(average) }))
    .sort((a, b) => b.amount - a.amount)
}
