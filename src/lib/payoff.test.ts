import { describe, expect, it } from 'vitest'
import {
  compareStrategies,
  monthsToPayoff,
  simulatePayoff,
  utilization,
  type PayoffCard,
} from './payoff'

describe('payoff math', () => {
  it('pays off a zero-APR balance in exact installments', () => {
    const result = simulatePayoff(10000, 0, 2500)
    expect(result.feasible).toBe(true)
    expect(result.months).toBe(4)
    expect(result.totalInterest).toBe(0)
    expect(result.totalPaid).toBe(10000)
  })

  it('returns no payoff when payment does not cover interest', () => {
    const result = simulatePayoff(100000, 36, 2000)
    expect(result.feasible).toBe(false)
    expect(result.months).toBeNull()
  })

  it('includes APR interest in months and total interest', () => {
    const result = simulatePayoff(12000, 24, 2000)
    expect(result.feasible).toBe(true)
    expect(result.months).toBeGreaterThan(6)
    expect(result.totalInterest).toBeGreaterThan(0)
    expect(result.totalPaid).toBeGreaterThan(12000)
    expect(monthsToPayoff(12000, 24, 2000)).toBe(result.months)
  })

  it('computes utilization from balance and limit', () => {
    expect(utilization(25000, 100000)).toBe(0.25)
    expect(utilization(100, 0)).toBe(0)
  })

  it('makes avalanche cheaper or equal versus snowball on mixed APRs', () => {
    const cards: PayoffCard[] = [
      { id: 'a', name: 'High APR', balance: 40000, apr: 42, minimumDue: 1500 },
      { id: 'b', name: 'Small balance', balance: 8000, apr: 18, minimumDue: 400 },
    ]
    const comparison = compareStrategies(cards, 8000)
    expect(comparison.avalanche.feasible).toBe(true)
    expect(comparison.snowball.feasible).toBe(true)
    expect(comparison.avalanche.order[0]).toBe('High APR')
    expect(comparison.snowball.order[0]).toBe('Small balance')
    expect(comparison.avalanche.totalInterest).toBeLessThanOrEqual(comparison.snowball.totalInterest)
  })
})
