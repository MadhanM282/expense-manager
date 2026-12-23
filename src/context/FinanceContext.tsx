import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, ensureSettings, isLive } from '../db/database'
import { DEFAULT_SETTINGS, type Settings } from '../db/types'
import { buildAlerts } from '../lib/alerts'
import { monthKey, todayISO } from '../lib/dates'
import { cashBalance, monthExpense, monthIncome, netWorth } from '../lib/summary'
import { notifyAlerts } from '../lib/notifications'

interface FinanceContextValue {
  ready: boolean
  settings: Settings
  today: string
  month: string
  tags: NonNullable<ReturnType<typeof useTags>>
  incomes: NonNullable<ReturnType<typeof useIncomes>>
  recurringIncomes: NonNullable<ReturnType<typeof useRecurring>>
  expenses: NonNullable<ReturnType<typeof useExpenses>>
  bills: NonNullable<ReturnType<typeof useBills>>
  cards: NonNullable<ReturnType<typeof useCards>>
  cardPayments: NonNullable<ReturnType<typeof useCardPayments>>
  goals: NonNullable<ReturnType<typeof useGoals>>
  contributions: NonNullable<ReturnType<typeof useContributions>>
  budgets: NonNullable<ReturnType<typeof useBudgets>>
  loans: NonNullable<ReturnType<typeof useLoans>>
  assets: NonNullable<ReturnType<typeof useAssets>>
  dismissed: string[]
  cash: number
  worth: ReturnType<typeof netWorth>
  monthIncomeTotal: number
  monthExpenseTotal: number
  alerts: ReturnType<typeof buildAlerts>
  refreshToday: () => void
}

function useTags() {
  return useLiveQuery(() => db.tags.filter(isLive).toArray(), [])
}
function useIncomes() {
  return useLiveQuery(async () => (await db.incomes.orderBy('date').reverse().toArray()).filter(isLive), [])
}
function useRecurring() {
  return useLiveQuery(() => db.recurringIncomes.filter(isLive).toArray(), [])
}
function useExpenses() {
  return useLiveQuery(async () => (await db.expenses.orderBy('date').reverse().toArray()).filter(isLive), [])
}
function useBills() {
  return useLiveQuery(() => db.bills.filter(isLive).toArray(), [])
}
function useCards() {
  return useLiveQuery(() => db.cards.filter(isLive).toArray(), [])
}
function useCardPayments() {
  return useLiveQuery(() => db.cardPayments.filter(isLive).toArray(), [])
}
function useGoals() {
  return useLiveQuery(() => db.goals.filter(isLive).toArray(), [])
}
function useContributions() {
  return useLiveQuery(() => db.contributions.filter(isLive).toArray(), [])
}
function useBudgets() {
  return useLiveQuery(() => db.budgets.filter(isLive).toArray(), [])
}
function useLoans() {
  return useLiveQuery(() => db.loans.filter(isLive).toArray(), [])
}
function useAssets() {
  return useLiveQuery(() => db.assets.filter(isLive).toArray(), [])
}

const FinanceContext = createContext<FinanceContextValue | null>(null)

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [booted, setBooted] = useState(false)
  const [today, setToday] = useState(todayISO())
  const settings = useLiveQuery(() => db.settings.get('app'), [])
  const tags = useTags()
  const incomes = useIncomes()
  const recurringIncomes = useRecurring()
  const expenses = useExpenses()
  const bills = useBills()
  const cards = useCards()
  const cardPayments = useCardPayments()
  const goals = useGoals()
  const contributions = useContributions()
  const budgets = useBudgets()
  const loans = useLoans()
  const assets = useAssets()
  const dismissedRows = useLiveQuery(() => db.dismissedAlerts.filter(isLive).toArray(), [])

  useEffect(() => {
    void ensureSettings().then(() => setBooted(true))
  }, [])

  useEffect(() => {
    const theme = settings?.theme ?? 'system'
    const dark =
      theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  }, [settings?.theme])

  const month = monthKey(today)
  const resolved = settings ?? DEFAULT_SETTINGS
  const cash = cashBalance(
    resolved.openingBalance,
    incomes ?? [],
    expenses ?? [],
    cardPayments ?? [],
    contributions ?? [],
  )
  const worth = netWorth({
    cash,
    goals: goals ?? [],
    assets: assets ?? [],
    cards: cards ?? [],
    loans: loans ?? [],
  })
  const dismissed = (dismissedRows ?? []).map((row) => row.id)
  const alerts = useMemo(() => {
    const built = buildAlerts({
      today,
      month,
      currency: resolved.currency,
      bills: bills ?? [],
      cards: cards ?? [],
      loans: loans ?? [],
      budgets: budgets ?? [],
      expenses: expenses ?? [],
      goals: goals ?? [],
      emergencyMonths: resolved.emergencyFundMonths,
    })
    return built.filter((alert) => !dismissed.includes(alert.id))
  }, [today, month, resolved.currency, resolved.emergencyFundMonths, bills, cards, loans, budgets, expenses, goals, dismissed])

  useEffect(() => {
    if (resolved.notificationsEnabled) {
      void notifyAlerts(alerts)
    }
  }, [alerts, resolved.notificationsEnabled])

  const ready =
    booted &&
    settings !== undefined &&
    tags !== undefined &&
    incomes !== undefined &&
    expenses !== undefined &&
    bills !== undefined &&
    cards !== undefined

  const value: FinanceContextValue = {
    ready,
    settings: resolved,
    today,
    month,
    tags: tags ?? [],
    incomes: incomes ?? [],
    recurringIncomes: recurringIncomes ?? [],
    expenses: expenses ?? [],
    bills: bills ?? [],
    cards: cards ?? [],
    cardPayments: cardPayments ?? [],
    goals: goals ?? [],
    contributions: contributions ?? [],
    budgets: budgets ?? [],
    loans: loans ?? [],
    assets: assets ?? [],
    dismissed,
    cash,
    worth,
    monthIncomeTotal: monthIncome(incomes ?? [], month),
    monthExpenseTotal: monthExpense(expenses ?? [], month),
    alerts,
    refreshToday: () => setToday(todayISO()),
  }

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
}

export function useFinance(): FinanceContextValue {
  const value = useContext(FinanceContext)
  if (!value) throw new Error('useFinance must be used within FinanceProvider')
  return value
}
