import { roundMoney } from './money'

export interface PayoffCard {
  id: string
  name: string
  balance: number
  apr: number
  minimumDue: number
}

export interface PayoffResult {
  months: number | null
  totalInterest: number
  totalPaid: number
  feasible: boolean
  reason?: string
}

export interface StrategyResult {
  name: 'avalanche' | 'snowball'
  months: number | null
  totalInterest: number
  totalPaid: number
  feasible: boolean
  order: string[]
  reason?: string
}

const MAX_MONTHS = 600

export function monthlyRate(apr: number): number {
  return apr / 100 / 12
}

export function simulatePayoff(balance: number, apr: number, monthlyPayment: number): PayoffResult {
  const start = roundMoney(balance)
  if (start <= 0) {
    return { months: 0, totalInterest: 0, totalPaid: 0, feasible: true }
  }
  if (monthlyPayment <= 0) {
    return {
      months: null,
      totalInterest: 0,
      totalPaid: 0,
      feasible: false,
      reason: 'Monthly payment must be greater than zero.',
    }
  }

  const rate = monthlyRate(apr)
  let remaining = start
  let totalInterest = 0
  let totalPaid = 0
  let months = 0

  while (remaining > 0.005 && months < MAX_MONTHS) {
    const interest = roundMoney(remaining * rate)
    if (monthlyPayment <= interest && remaining + interest > monthlyPayment) {
      return {
        months: null,
        totalInterest: roundMoney(totalInterest),
        totalPaid: roundMoney(totalPaid),
        feasible: false,
        reason: 'Payment does not cover monthly interest, so the balance will not fall.',
      }
    }
    const payment = Math.min(monthlyPayment, roundMoney(remaining + interest))
    remaining = roundMoney(remaining + interest - payment)
    totalInterest = roundMoney(totalInterest + interest)
    totalPaid = roundMoney(totalPaid + payment)
    months += 1
  }

  if (remaining > 0.005) {
    return {
      months: null,
      totalInterest,
      totalPaid,
      feasible: false,
      reason: 'Payoff would take longer than 50 years at this payment.',
    }
  }

  return { months, totalInterest, totalPaid, feasible: true }
}

export function monthsToPayoff(balance: number, apr: number, monthlyPayment: number): number | null {
  return simulatePayoff(balance, apr, monthlyPayment).months
}

export function avalancheOrder(cards: PayoffCard[]): PayoffCard[] {
  return [...cards].sort((a, b) => b.apr - a.apr || b.balance - a.balance)
}

export function snowballOrder(cards: PayoffCard[]): PayoffCard[] {
  return [...cards].sort((a, b) => a.balance - b.balance || b.apr - a.apr)
}

export function simulateStrategy(
  cards: PayoffCard[],
  monthlyBudget: number,
  strategy: 'avalanche' | 'snowball',
): StrategyResult {
  const active = cards
    .filter((card) => card.balance > 0)
    .map((card) => ({ ...card, balance: roundMoney(card.balance) }))
  const order = (strategy === 'avalanche' ? avalancheOrder(active) : snowballOrder(active)).map((card) => card.name)

  if (active.length === 0) {
    return { name: strategy, months: 0, totalInterest: 0, totalPaid: 0, feasible: true, order }
  }

  const minimums = active.reduce((sum, card) => sum + Math.max(card.minimumDue, 0), 0)
  if (monthlyBudget + 0.001 < minimums) {
    return {
      name: strategy,
      months: null,
      totalInterest: 0,
      totalPaid: 0,
      feasible: false,
      order,
      reason: 'Monthly budget is below the combined minimum dues.',
    }
  }

  let months = 0
  let totalInterest = 0
  let totalPaid = 0

  while (active.some((card) => card.balance > 0.005) && months < MAX_MONTHS) {
    months += 1
    let budget = monthlyBudget

    for (const card of active) {
      if (card.balance <= 0.005) continue
      const interest = roundMoney(card.balance * monthlyRate(card.apr))
      card.balance = roundMoney(card.balance + interest)
      totalInterest = roundMoney(totalInterest + interest)
    }

    for (const card of active) {
      if (card.balance <= 0.005) continue
      const minPay = Math.min(card.balance, Math.max(card.minimumDue, 0), budget)
      card.balance = roundMoney(card.balance - minPay)
      budget = roundMoney(budget - minPay)
      totalPaid = roundMoney(totalPaid + minPay)
    }

    const ranked = strategy === 'avalanche' ? avalancheOrder(active) : snowballOrder(active)
    for (const card of ranked) {
      if (budget <= 0.005) break
      if (card.balance <= 0.005) continue
      const extra = Math.min(card.balance, budget)
      card.balance = roundMoney(card.balance - extra)
      budget = roundMoney(budget - extra)
      totalPaid = roundMoney(totalPaid + extra)
    }

    const stillOwing = active.some((card) => card.balance > 0.005)
    const unpaidInterestOnly =
      stillOwing &&
      active.every((card) => {
        if (card.balance <= 0.005) return true
        return monthlyBudget <= roundMoney(card.balance * monthlyRate(card.apr)) && card.minimumDue <= 0
      })
    if (unpaidInterestOnly && months > 1) {
      return {
        name: strategy,
        months: null,
        totalInterest,
        totalPaid,
        feasible: false,
        order,
        reason: 'Budget cannot reduce the remaining balances.',
      }
    }
  }

  if (active.some((card) => card.balance > 0.005)) {
    return {
      name: strategy,
      months: null,
      totalInterest,
      totalPaid,
      feasible: false,
      order,
      reason: 'Strategy would take longer than 50 years.',
    }
  }

  return { name: strategy, months, totalInterest, totalPaid, feasible: true, order }
}

export function compareStrategies(cards: PayoffCard[], monthlyBudget: number): {
  avalanche: StrategyResult
  snowball: StrategyResult
} {
  return {
    avalanche: simulateStrategy(cards, monthlyBudget, 'avalanche'),
    snowball: simulateStrategy(cards, monthlyBudget, 'snowball'),
  }
}

export function utilization(balance: number, limit: number): number {
  if (limit <= 0) return 0
  return clampRatio(balance / limit)
}

function clampRatio(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, value)
}
