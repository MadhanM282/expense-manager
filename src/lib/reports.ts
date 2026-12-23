import type { Expense, Income } from '../db/types'
import { monthExpense, monthIncome, savingsRate } from './summary'
import { roundMoney } from './money'
import { shiftMonth } from './dates'
import { sumByCategory } from './budgets'

export interface MonthReport {
  month: string
  income: number
  expense: number
  net: number
  savingsRate: number
  categories: { category: string; amount: number; share: number }[]
}

export interface MonthComparison {
  current: MonthReport
  previous: MonthReport
  incomeDelta: number
  expenseDelta: number
  netDelta: number
}

export function buildMonthReport(incomes: Income[], expenses: Expense[], month: string): MonthReport {
  const monthExpenses = expenses.filter((row) => row.date.startsWith(month))
  const income = monthIncome(incomes, month)
  const expense = monthExpense(expenses, month)
  const totals = sumByCategory(monthExpenses)
  const categories = Object.entries(totals)
    .map(([category, amount]) => ({
      category,
      amount,
      share: expense > 0 ? roundMoney((amount / expense) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount)

  return {
    month,
    income,
    expense,
    net: roundMoney(income - expense),
    savingsRate: savingsRate(income, expense),
    categories,
  }
}

export function compareMonths(incomes: Income[], expenses: Expense[], month: string): MonthComparison {
  const current = buildMonthReport(incomes, expenses, month)
  const previous = buildMonthReport(incomes, expenses, shiftMonth(month, -1))
  return {
    current,
    previous,
    incomeDelta: roundMoney(current.income - previous.income),
    expenseDelta: roundMoney(current.expense - previous.expense),
    netDelta: roundMoney(current.net - previous.net),
  }
}
