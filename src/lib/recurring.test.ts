import { describe, expect, it } from 'vitest'
import { addMonths } from './dates'
import { advanceUntilAfter, dueDateInMonth, firstDueOnOrAfter, nextDueDate } from './recurring'

describe('recurring due dates', () => {
  it('clamps month-end due days', () => {
    expect(dueDateInMonth(2026, 2, 31)).toBe('2026-02-28')
    expect(dueDateInMonth(2024, 2, 31)).toBe('2024-02-29')
    expect(dueDateInMonth(2026, 4, 31)).toBe('2026-04-30')
  })

  it('advances monthly, quarterly, and yearly frequencies', () => {
    expect(nextDueDate('2026-01-31', 'monthly', 31)).toBe('2026-02-28')
    expect(nextDueDate('2026-11-15', 'quarterly', 15)).toBe('2027-02-15')
    expect(nextDueDate('2026-02-28', 'yearly', 28)).toBe('2027-02-28')
  })

  it('finds the first due date on or after today', () => {
    expect(firstDueOnOrAfter('2026-12-23', 20, 'monthly')).toBe('2027-01-20')
    expect(firstDueOnOrAfter('2026-12-23', 23, 'monthly')).toBe('2026-12-23')
    expect(firstDueOnOrAfter('2026-12-23', 28, 'monthly')).toBe('2026-12-28')
  })

  it('rolls an overdue date forward until it is after payment day', () => {
    expect(advanceUntilAfter('2026-10-05', '2026-12-23', 'monthly', 5)).toBe('2027-01-05')
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
  })
})
