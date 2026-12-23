import type { Frequency } from '../lib/recurring'

export type PaymentMethod = 'cash' | 'upi' | 'debit' | 'credit'
export type ThemePreference = 'light' | 'dark' | 'system'
export type GoalKind = 'emergency' | 'goal'
export type AlertSeverity = 'info' | 'warning' | 'critical'
export type AlertKind =
  | 'bill_upcoming'
  | 'bill_overdue'
  | 'card_due'
  | 'card_overdue'
  | 'budget_warning'
  | 'budget_overspend'
  | 'high_utilization'
  | 'low_emergency_fund'
  | 'loan_due'

export interface Settings {
  id: 'app'
  name: string
  currency: string
  theme: ThemePreference
  openingBalance: number
  emergencyFundMonths: number
  onboardingComplete: boolean
  pinEnabled: boolean
  pinSalt: string | null
  pinHash: string | null
  notificationsEnabled: boolean
  demoLoaded: boolean
}

export interface Tag {
  id: string
  name: string
  color: string
}

export interface Income {
  id: string
  amount: number
  date: string
  category: string
  source: string
  notes: string
  tags: string[]
  recurringId?: string
  createdAt: string
}

export interface RecurringIncome {
  id: string
  amount: number
  category: string
  source: string
  frequency: Frequency
  nextDate: string
  notes: string
  active: boolean
}

export interface Expense {
  id: string
  amount: number
  date: string
  category: string
  paymentMethod: PaymentMethod
  merchant: string
  notes: string
  tags: string[]
  cardId?: string
  billId?: string
  loanId?: string
  createdAt: string
}

export interface Bill {
  id: string
  name: string
  amount: number
  category: string
  frequency: Frequency
  dueDay: number
  nextDueDate: string
  paymentMethod: PaymentMethod
  cardId?: string
  notes: string
  active: boolean
  lastPaidDate?: string
}

export interface CreditCard {
  id: string
  name: string
  last4: string
  limit: number
  balance: number
  statementDay: number
  dueDay: number
  minimumDue: number
  apr: number
  notes: string
}

export interface CardPayment {
  id: string
  cardId: string
  amount: number
  date: string
  notes: string
}

export interface SavingsGoal {
  id: string
  name: string
  kind: GoalKind
  targetAmount: number
  targetDate: string
  currentAmount: number
  notes: string
}

export interface Contribution {
  id: string
  goalId: string
  amount: number
  date: string
  notes: string
}

export interface Budget {
  id: string
  category: string
  month: string
  amount: number
}

export interface Loan {
  id: string
  name: string
  lender: string
  principal: number
  remaining: number
  emi: number
  interestRate: number
  tenureMonths: number
  startDate: string
  nextDueDate: string
  notes: string
}

export interface LoanPayment {
  id: string
  loanId: string
  amount: number
  date: string
  notes: string
}

export interface Asset {
  id: string
  name: string
  type: string
  value: number
  notes: string
}

export interface DismissedAlert {
  id: string
}

export interface AppAlert {
  id: string
  kind: AlertKind
  title: string
  body: string
  severity: AlertSeverity
  href: string
}

export const EXPENSE_CATEGORIES = [
  'Food & dining',
  'Groceries',
  'Transport',
  'Rent',
  'Utilities',
  'Shopping',
  'Health',
  'Entertainment',
  'Education',
  'Travel',
  'Subscriptions',
  'EMI / Loans',
  'Family',
  'Other',
] as const

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Cash',
  'Refund',
  'Gift',
  'Interest',
  'Other',
] as const

export const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'cash', label: 'Cash' },
  { id: 'upi', label: 'UPI' },
  { id: 'debit', label: 'Debit card' },
  { id: 'credit', label: 'Credit card' },
]

export const ASSET_TYPES = ['Savings account', 'Fixed deposit', 'Mutual fund', 'Gold', 'Cash', 'Other']

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  name: 'Madhan',
  currency: 'INR',
  theme: 'system',
  openingBalance: 0,
  emergencyFundMonths: 6,
  onboardingComplete: false,
  pinEnabled: false,
  pinSalt: null,
  pinHash: null,
  notificationsEnabled: false,
  demoLoaded: false,
}
