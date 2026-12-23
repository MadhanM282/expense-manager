import { describe, expect, it } from 'vitest'
import { budgetProgress, sumByCategory } from './budgets'

describe('budget progress', () => {
  it('stays ok below the warning threshold', () => {
    const progress = budgetProgress(4000, 10000)
    expect(progress.status).toBe('ok')
    expect(progress.remaining).toBe(6000)
    expect(progress.percent).toBe(40)
  })

  it('warns at 80 percent of the limit', () => {
    const progress = budgetProgress(8000, 10000)
    expect(progress.status).toBe('warning')
    expect(progress.ratio).toBe(0.8)
  })

  it('marks overspend when spent exceeds the limit', () => {
    const progress = budgetProgress(12500, 10000)
    expect(progress.status).toBe('over')
    expect(progress.remaining).toBe(-2500)
  })

  it('sums spend by category', () => {
    const totals = sumByCategory([
      { category: 'Food', amount: 200 },
      { category: 'Food', amount: 50.5 },
      { category: 'Travel', amount: 900 },
    ])
    expect(totals.Food).toBe(250.5)
    expect(totals.Travel).toBe(900)
  })
})
