import { addMonths, clampDay, compareISO, parseISODate, toISODate } from './dates'

export type Frequency = 'monthly' | 'quarterly' | 'yearly'

export function monthsForFrequency(frequency: Frequency): number {
  if (frequency === 'quarterly') return 3
  if (frequency === 'yearly') return 12
  return 1
}

export function dueDateInMonth(year: number, month: number, dueDay: number): string {
  return toISODate(year, month, clampDay(year, month, dueDay))
}

export function nextDueDate(fromISO: string, frequency: Frequency, dueDay?: number): string {
  const advanced = addMonths(fromISO, monthsForFrequency(frequency))
  if (dueDay == null) return advanced
  const { year, month } = parseISODate(advanced)
  return dueDateInMonth(year, month, dueDay)
}

export function firstDueOnOrAfter(today: string, dueDay: number, frequency: Frequency, anchorISO?: string): string {
  if (anchorISO && compareISO(anchorISO, today) >= 0) return anchorISO
  const { year, month } = parseISODate(today)
  let candidate = dueDateInMonth(year, month, dueDay)
  if (compareISO(candidate, today) < 0) {
    candidate = nextDueDate(candidate, frequency, dueDay)
  }
  return candidate
}

export function isOverdue(dueISO: string, today: string): boolean {
  return compareISO(dueISO, today) < 0
}

export function isDueSoon(dueISO: string, today: string, withinDays = 5): boolean {
  if (isOverdue(dueISO, today)) return false
  const { year, month, day } = parseISODate(today)
  const limit = toISODate(year, month, day)
  const due = dueISO
  const diff =
    (Date.UTC(parseISODate(due).year, parseISODate(due).month - 1, parseISODate(due).day) -
      Date.UTC(parseISODate(limit).year, parseISODate(limit).month - 1, parseISODate(limit).day)) /
    86_400_000
  return diff >= 0 && diff <= withinDays
}

export function advanceUntilAfter(dueISO: string, today: string, frequency: Frequency, dueDay?: number): string {
  let next = dueISO
  let guard = 0
  while (compareISO(next, today) <= 0 && guard < 48) {
    next = nextDueDate(next, frequency, dueDay)
    guard += 1
  }
  return next
}
