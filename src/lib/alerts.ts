import type {
  AppAlert,
  Bill,
  Budget,
  CreditCard,
  Expense,
  Loan,
  SavingsGoal,
} from '../db/types'
import { budgetProgress, sumByCategory } from './budgets'
import { diffDays, formatDisplayDate } from './dates'
import { formatMoney } from './money'
import { utilization } from './payoff'
import { emergencyTarget } from './summary'

export function buildAlerts(params: {
  today: string
  month: string
  currency: string
  bills: Bill[]
  cards: CreditCard[]
  loans: Loan[]
  budgets: Budget[]
  expenses: Expense[]
  goals: SavingsGoal[]
  emergencyMonths: number
}): AppAlert[] {
  const alerts: AppAlert[] = []
  const money = (value: number) => formatMoney(value, params.currency)

  for (const bill of params.bills.filter((item) => item.active)) {
    const days = diffDays(params.today, bill.nextDueDate)
    if (days < 0) {
      alerts.push({
        id: `bill_overdue:${bill.id}:${bill.nextDueDate}`,
        kind: 'bill_overdue',
        title: `${bill.name} is overdue`,
        body: `${money(bill.amount)} was due on ${formatDisplayDate(bill.nextDueDate)}.`,
        severity: 'critical',
        href: '/bills',
      })
    } else if (days <= 5) {
      alerts.push({
        id: `bill_upcoming:${bill.id}:${bill.nextDueDate}`,
        kind: 'bill_upcoming',
        title: `${bill.name} due ${days === 0 ? 'today' : `in ${days} day${days === 1 ? '' : 's'}`}`,
        body: `${money(bill.amount)} · ${formatDisplayDate(bill.nextDueDate)}`,
        severity: days <= 1 ? 'warning' : 'info',
        href: '/bills',
      })
    }
  }

  for (const card of params.cards) {
    const due = dueDateForCard(params.today, card.dueDay)
    const days = diffDays(params.today, due)
    if (card.balance > 0 && days < 0) {
      alerts.push({
        id: `card_overdue:${card.id}:${due}`,
        kind: 'card_overdue',
        title: `${card.name} payment overdue`,
        body: `Minimum due ${money(card.minimumDue)} · balance ${money(card.balance)}.`,
        severity: 'critical',
        href: '/cards',
      })
    } else if (card.balance > 0 && days <= 5) {
      alerts.push({
        id: `card_due:${card.id}:${due}`,
        kind: 'card_due',
        title: `${card.name} due ${days === 0 ? 'today' : `in ${days} day${days === 1 ? '' : 's'}`}`,
        body: `Minimum due ${money(card.minimumDue)} on ${formatDisplayDate(due)}.`,
        severity: days <= 1 ? 'warning' : 'info',
        href: '/cards',
      })
    }

    const used = utilization(card.balance, card.limit)
    if (used >= 0.7) {
      alerts.push({
        id: `high_utilization:${card.id}:${params.month}`,
        kind: 'high_utilization',
        title: `${card.name} utilization is high`,
        body: `${Math.round(used * 100)}% of the ${money(card.limit)} limit is in use.`,
        severity: used >= 0.9 ? 'critical' : 'warning',
        href: '/cards',
      })
    }
  }

  for (const loan of params.loans.filter((item) => item.remaining > 0)) {
    const days = diffDays(params.today, loan.nextDueDate)
    if (days <= 5) {
      alerts.push({
        id: `loan_due:${loan.id}:${loan.nextDueDate}`,
        kind: 'loan_due',
        title: days < 0 ? `${loan.name} EMI overdue` : `${loan.name} EMI due soon`,
        body: `${money(loan.emi)} · ${formatDisplayDate(loan.nextDueDate)}`,
        severity: days < 0 ? 'critical' : 'warning',
        href: '/loans',
      })
    }
  }

  const monthExpenses = params.expenses.filter((row) => row.date.startsWith(params.month))
  const spent = sumByCategory(monthExpenses)
  for (const budget of params.budgets.filter((row) => row.month === params.month)) {
    const progress = budgetProgress(spent[budget.category] ?? 0, budget.amount)
    if (progress.status === 'over') {
      alerts.push({
        id: `budget_overspend:${budget.id}:${params.month}`,
        kind: 'budget_overspend',
        title: `${budget.category} is over budget`,
        body: `${money(progress.spent)} spent of ${money(progress.limit)}.`,
        severity: 'critical',
        href: '/budgets',
      })
    } else if (progress.status === 'warning') {
      alerts.push({
        id: `budget_warning:${budget.id}:${params.month}`,
        kind: 'budget_warning',
        title: `${budget.category} is close to the limit`,
        body: `${progress.percent}% of ${money(progress.limit)} used.`,
        severity: 'warning',
        href: '/budgets',
      })
    }
  }

  const emergency = params.goals.find((goal) => goal.kind === 'emergency')
  const monthlySpend = monthExpenses.reduce((sum, row) => sum + row.amount, 0)
  const target = emergency?.targetAmount || emergencyTarget(monthlySpend, params.emergencyMonths)
  const current = emergency?.currentAmount ?? 0
  if (target > 0 && current < target * 0.5) {
    alerts.push({
      id: `low_emergency_fund:${params.month}`,
      kind: 'low_emergency_fund',
      title: 'Emergency fund is below half the target',
      body: `${money(current)} saved of ${money(target)}.`,
      severity: 'warning',
      href: '/savings',
    })
  }

  const rank = { critical: 0, warning: 1, info: 2 }
  return alerts.sort((a, b) => rank[a.severity] - rank[b.severity])
}

function dueDateForCard(today: string, dueDay: number): string {
  const year = Number(today.slice(0, 4))
  const month = Number(today.slice(5, 7))
  const day = Math.min(dueDay, new Date(Date.UTC(year, month, 0)).getUTCDate())
  const candidate = `${today.slice(0, 7)}-${String(day).padStart(2, '0')}`
  if (candidate >= today) return candidate
  const nextMonth = month === 12 ? 1 : month + 1
  const nextYear = month === 12 ? year + 1 : year
  const nextDay = Math.min(dueDay, new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate())
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}-${String(nextDay).padStart(2, '0')}`
}
