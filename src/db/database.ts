import Dexie, { type Table } from 'dexie'
import type {
  Asset,
  Bill,
  Budget,
  CardPayment,
  Contribution,
  CreditCard,
  DismissedAlert,
  Expense,
  Income,
  Loan,
  LoanPayment,
  RecurringIncome,
  SavingsGoal,
  Settings,
  Tag,
} from './types'
import { DEFAULT_SETTINGS } from './types'

export class KhataDB extends Dexie {
  settings!: Table<Settings, string>
  tags!: Table<Tag, string>
  incomes!: Table<Income, string>
  recurringIncomes!: Table<RecurringIncome, string>
  expenses!: Table<Expense, string>
  bills!: Table<Bill, string>
  cards!: Table<CreditCard, string>
  cardPayments!: Table<CardPayment, string>
  goals!: Table<SavingsGoal, string>
  contributions!: Table<Contribution, string>
  budgets!: Table<Budget, string>
  loans!: Table<Loan, string>
  loanPayments!: Table<LoanPayment, string>
  assets!: Table<Asset, string>
  dismissedAlerts!: Table<DismissedAlert, string>

  constructor() {
    super('khata-finance')
    this.version(1).stores({
      settings: 'id',
      tags: 'id, name',
      incomes: 'id, date, category, source',
      recurringIncomes: 'id, nextDate, active',
      expenses: 'id, date, category, paymentMethod, merchant, cardId',
      bills: 'id, nextDueDate, active',
      cards: 'id, name',
      cardPayments: 'id, cardId, date',
      goals: 'id, kind',
      contributions: 'id, goalId, date',
      budgets: 'id, month, category',
      loans: 'id, nextDueDate',
      loanPayments: 'id, loanId, date',
      assets: 'id, type',
      dismissedAlerts: 'id',
    })
  }
}

export const db = new KhataDB()

export async function ensureSettings(): Promise<Settings> {
  const existing = await db.settings.get('app')
  if (existing) return existing
  await db.settings.put(DEFAULT_SETTINGS)
  return DEFAULT_SETTINGS
}

export interface BackupPayload {
  version: 1
  exportedAt: string
  settings: Settings[]
  tags: Tag[]
  incomes: Income[]
  recurringIncomes: RecurringIncome[]
  expenses: Expense[]
  bills: Bill[]
  cards: CreditCard[]
  cardPayments: CardPayment[]
  goals: SavingsGoal[]
  contributions: Contribution[]
  budgets: Budget[]
  loans: Loan[]
  loanPayments: LoanPayment[]
  assets: Asset[]
  dismissedAlerts: DismissedAlert[]
}

export async function exportBackup(): Promise<BackupPayload> {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: await db.settings.toArray(),
    tags: await db.tags.toArray(),
    incomes: await db.incomes.toArray(),
    recurringIncomes: await db.recurringIncomes.toArray(),
    expenses: await db.expenses.toArray(),
    bills: await db.bills.toArray(),
    cards: await db.cards.toArray(),
    cardPayments: await db.cardPayments.toArray(),
    goals: await db.goals.toArray(),
    contributions: await db.contributions.toArray(),
    budgets: await db.budgets.toArray(),
    loans: await db.loans.toArray(),
    loanPayments: await db.loanPayments.toArray(),
    assets: await db.assets.toArray(),
    dismissedAlerts: await db.dismissedAlerts.toArray(),
  }
}

export async function importBackup(payload: BackupPayload): Promise<void> {
  if (payload.version !== 1) {
    throw new Error('Unsupported backup version')
  }
  await db.transaction(
    'rw',
    [
      db.settings,
      db.tags,
      db.incomes,
      db.recurringIncomes,
      db.expenses,
      db.bills,
      db.cards,
      db.cardPayments,
      db.goals,
      db.contributions,
      db.budgets,
      db.loans,
      db.loanPayments,
      db.assets,
      db.dismissedAlerts,
    ],
    async () => {
      await Promise.all([
        db.settings.clear(),
        db.tags.clear(),
        db.incomes.clear(),
        db.recurringIncomes.clear(),
        db.expenses.clear(),
        db.bills.clear(),
        db.cards.clear(),
        db.cardPayments.clear(),
        db.goals.clear(),
        db.contributions.clear(),
        db.budgets.clear(),
        db.loans.clear(),
        db.loanPayments.clear(),
        db.assets.clear(),
        db.dismissedAlerts.clear(),
      ])
      await db.settings.bulkPut(payload.settings.length ? payload.settings : [DEFAULT_SETTINGS])
      await db.tags.bulkPut(payload.tags ?? [])
      await db.incomes.bulkPut(payload.incomes ?? [])
      await db.recurringIncomes.bulkPut(payload.recurringIncomes ?? [])
      await db.expenses.bulkPut(payload.expenses ?? [])
      await db.bills.bulkPut(payload.bills ?? [])
      await db.cards.bulkPut(payload.cards ?? [])
      await db.cardPayments.bulkPut(payload.cardPayments ?? [])
      await db.goals.bulkPut(payload.goals ?? [])
      await db.contributions.bulkPut(payload.contributions ?? [])
      await db.budgets.bulkPut(payload.budgets ?? [])
      await db.loans.bulkPut(payload.loans ?? [])
      await db.loanPayments.bulkPut(payload.loanPayments ?? [])
      await db.assets.bulkPut(payload.assets ?? [])
      await db.dismissedAlerts.bulkPut(payload.dismissedAlerts ?? [])
    },
  )
}

export async function clearAllData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.settings,
      db.tags,
      db.incomes,
      db.recurringIncomes,
      db.expenses,
      db.bills,
      db.cards,
      db.cardPayments,
      db.goals,
      db.contributions,
      db.budgets,
      db.loans,
      db.loanPayments,
      db.assets,
      db.dismissedAlerts,
    ],
    async () => {
      await Promise.all([
        db.tags.clear(),
        db.incomes.clear(),
        db.recurringIncomes.clear(),
        db.expenses.clear(),
        db.bills.clear(),
        db.cards.clear(),
        db.cardPayments.clear(),
        db.goals.clear(),
        db.contributions.clear(),
        db.budgets.clear(),
        db.loans.clear(),
        db.loanPayments.clear(),
        db.assets.clear(),
        db.dismissedAlerts.clear(),
      ])
      await db.settings.put({ ...DEFAULT_SETTINGS, onboardingComplete: true })
    },
  )
}
