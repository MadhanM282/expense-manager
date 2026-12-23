import { describe, expect, it } from 'vitest'
import { formatMoney, parseAmount, roundMoney } from './money'
import { savingsRate } from './summary'
import { buildMonthReport } from './reports'

describe('money and reports', () => {
  it('formats INR with Indian grouping', () => {
    const formatted = formatMoney(123456, 'INR')
    expect(formatted).toContain('1,23,456')
    expect(formatted).toMatch(/₹|INR/)
  })

  it('parses and rounds amounts', () => {
    expect(parseAmount('₹1,234.567')).toBe(1234.57)
    expect(roundMoney(10.005)).toBe(10.01)
  })

  it('computes savings rate and monthly totals', () => {
    expect(savingsRate(100000, 75000)).toBe(25)
    const report = buildMonthReport(
      [{ id: '1', amount: 50000, date: '2026-12-01', category: 'Salary', source: 'Job', notes: '', tags: [], createdAt: '' }],
      [{ id: '2', amount: 12000, date: '2026-12-04', category: 'Rent', paymentMethod: 'upi', merchant: 'Landlord', notes: '', tags: [], createdAt: '' }],
      '2026-12',
    )
    expect(report.income).toBe(50000)
    expect(report.expense).toBe(12000)
    expect(report.net).toBe(38000)
    expect(report.categories[0]?.category).toBe('Rent')
  })
})
