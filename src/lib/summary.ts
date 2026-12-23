import type { Asset, CardPayment, Contribution, CreditCard, Expense, Income, Loan, SavingsGoal } from '../db/types'
import { roundMoney } from './money'

export function cashBalance(
  openingBalance: number,
  incomes: Income[],
  expenses: Expense[],
  cardPayments: CardPayment[],
  contributions: Contribution[],
): number {
  const income = incomes.reduce((sum, row) => sum + row.amount, 0)
  const cashExpenses = expenses
    .filter((row) => row.paymentMethod !== 'credit')
    .reduce((sum, row) => sum + row.amount, 0)
  const paidToCards = cardPayments.reduce((sum, row) => sum + row.amount, 0)
  const saved = contributions.reduce((sum, row) => sum + row.amount, 0)
  return roundMoney(openingBalance + income - cashExpenses - paidToCards - saved)
}

export function netWorth(params: {
  cash: number
  goals: SavingsGoal[]
  assets: Asset[]
  cards: CreditCard[]
  loans: Loan[]
}): { assets: number; liabilities: number; net: number } {
  const goalTotal = params.goals.reduce((sum, goal) => sum + goal.currentAmount, 0)
  const assetTotal = params.assets.reduce((sum, asset) => sum + asset.value, 0)
  const assets = roundMoney(params.cash + goalTotal + assetTotal)
  const liabilities = roundMoney(
    params.cards.reduce((sum, card) => sum + card.balance, 0) +
      params.loans.reduce((sum, loan) => sum + loan.remaining, 0),
  )
  return { assets, liabilities, net: roundMoney(assets - liabilities) }
}

export function monthIncome(incomes: Income[], month: string): number {
  return roundMoney(incomes.filter((row) => row.date.startsWith(month)).reduce((sum, row) => sum + row.amount, 0))
}

export function monthExpense(expenses: Expense[], month: string): number {
  return roundMoney(expenses.filter((row) => row.date.startsWith(month)).reduce((sum, row) => sum + row.amount, 0))
}

export function savingsRate(income: number, expense: number): number {
  if (income <= 0) return 0
  return roundMoney(((income - expense) / income) * 100)
}

export function emergencyTarget(monthlyExpenses: number, months: number): number {
  return roundMoney(Math.max(0, monthlyExpenses) * Math.max(0, months))
}
