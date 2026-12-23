import { addDays, addMonths, monthKey, startOfMonth, todayISO } from '../lib/dates'
import { uid } from '../lib/id'
import { emergencyTarget } from '../lib/summary'
import { db, ensureSettings } from './database'
import type { Expense, Income, PaymentMethod } from './types'

function isoDaysAgo(today: string, days: number): string {
  return addDays(today, -days)
}

export async function loadDemoData(): Promise<void> {
  const today = todayISO()
  const month = monthKey(today)
  const prevMonthStart = startOfMonth(addMonths(`${month}-01`, -1))
  const settings = await ensureSettings()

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

      const hdfc = uid()
      const icici = uid()
      const emergencyId = uid()
      const laptopId = uid()
      const tripId = uid()
      const bikeLoan = uid()

      await db.tags.bulkAdd([
        { id: uid(), name: 'work', color: '#0E7C66' },
        { id: uid(), name: 'personal', color: '#C9842A' },
        { id: uid(), name: 'family', color: '#3B6EA5' },
        { id: uid(), name: 'bill', color: '#8A4B2F' },
      ])

      await db.cards.bulkAdd([
        {
          id: hdfc,
          name: 'HDFC Millennia',
          last4: '4412',
          limit: 250000,
          balance: 42850,
          statementDay: 12,
          dueDay: 2,
          minimumDue: 2140,
          apr: 42,
          notes: 'Cashback card for dining and Amazon',
        },
        {
          id: icici,
          name: 'Amazon Pay ICICI',
          last4: '8821',
          limit: 180000,
          balance: 18640,
          statementDay: 18,
          dueDay: 8,
          minimumDue: 980,
          apr: 39,
          notes: 'Used for shopping and subscriptions',
        },
      ])

      const incomes: Income[] = [
        income(addDays(startOfMonth(today), 0), 185000, 'Salary', 'Nimbus Labs', 'Monthly salary', ['work']),
        income(isoDaysAgo(today, 18), 22000, 'Freelance', 'Studio Kite', 'Landing page sprint', ['work']),
        income(isoDaysAgo(today, 9), 3500, 'Refund', 'Amazon', 'Returned headphones', ['personal']),
        income(isoDaysAgo(today, 4), 2000, 'Cash', 'Family', 'Cash received from home', ['family']),
        income(addDays(prevMonthStart, 0), 185000, 'Salary', 'Nimbus Labs', 'Monthly salary', ['work']),
        income(addDays(prevMonthStart, 11), 15000, 'Freelance', 'Local client', 'Dashboard fixes', ['work']),
        income(addDays(prevMonthStart, 20), 1200, 'Interest', 'HDFC Bank', 'Savings interest', ['personal']),
        ...[-2, -3, -4, -5].map((delta) =>
          income(startOfMonth(addMonths(`${month}-01`, delta)), 185000, 'Salary', 'Nimbus Labs', 'Monthly salary', ['work']),
        ),
      ]
      await db.incomes.bulkAdd(incomes)

      await db.recurringIncomes.bulkAdd([
        {
          id: uid(),
          amount: 185000,
          category: 'Salary',
          source: 'Nimbus Labs',
          frequency: 'monthly',
          nextDate: addMonths(startOfMonth(today), 1),
          notes: 'Salary credit on the 1st',
          active: true,
        },
        {
          id: uid(),
          amount: 8000,
          category: 'Freelance',
          source: 'Retainer · Pixel & Co',
          frequency: 'monthly',
          nextDate: addDays(today, 6),
          notes: 'Design system retainer',
          active: true,
        },
      ])

      const expenses: Expense[] = [
        expense(isoDaysAgo(today, 1), 420, 'Food & dining', 'upi', 'Third Wave Coffee', ['personal']),
        expense(isoDaysAgo(today, 1), 186, 'Transport', 'upi', 'Namma Metro', ['work']),
        expense(isoDaysAgo(today, 2), 1280, 'Groceries', 'upi', 'Nature Basket', ['family']),
        expense(isoDaysAgo(today, 3), 649, 'Entertainment', 'credit', 'BookMyShow', ['personal'], hdfc),
        expense(isoDaysAgo(today, 3), 2399, 'Shopping', 'credit', 'Myntra', ['personal'], icici),
        expense(isoDaysAgo(today, 4), 540, 'Food & dining', 'upi', 'Meghana Foods', ['family']),
        expense(isoDaysAgo(today, 5), 199, 'Subscriptions', 'credit', 'Spotify', ['personal'], icici),
        expense(isoDaysAgo(today, 6), 2100, 'Health', 'debit', 'Apollo Pharmacy', ['family']),
        expense(isoDaysAgo(today, 7), 860, 'Transport', 'upi', 'Uber', ['work']),
        expense(isoDaysAgo(today, 8), 1540, 'Groceries', 'upi', 'DMart', ['family']),
        expense(isoDaysAgo(today, 8), 7999, 'Shopping', 'credit', 'Croma', ['personal'], hdfc),
        expense(isoDaysAgo(today, 10), 320, 'Food & dining', 'cash', 'Darshini', ['personal']),
        expense(isoDaysAgo(today, 11), 1499, 'Utilities', 'upi', 'ACT Fibernet', ['bill']),
        expense(isoDaysAgo(today, 12), 28000, 'Rent', 'upi', 'Landlord', ['family', 'bill']),
        expense(isoDaysAgo(today, 13), 2450, 'Utilities', 'upi', 'BESCOM', ['bill']),
        expense(isoDaysAgo(today, 14), 719, 'Subscriptions', 'credit', 'Netflix', ['personal'], icici),
        expense(isoDaysAgo(today, 15), 399, 'Utilities', 'upi', 'Airtel Prepaid', ['personal']),
        expense(isoDaysAgo(today, 16), 1120, 'Food & dining', 'upi', 'Toit', ['personal']),
        expense(isoDaysAgo(today, 17), 4500, 'Education', 'debit', 'Frontend Masters', ['work']),
        expense(isoDaysAgo(today, 19), 980, 'Transport', 'upi', 'Indian Oil', ['personal']),
        expense(isoDaysAgo(today, 20), 2650, 'Family', 'upi', 'Parents UPI', ['family']),
        expense(isoDaysAgo(today, 21), 13400, 'EMI / Loans', 'upi', 'HDFC Bank', ['bill']),
        expense(addDays(prevMonthStart, 2), 28000, 'Rent', 'upi', 'Landlord', ['family', 'bill']),
        expense(addDays(prevMonthStart, 4), 1680, 'Groceries', 'upi', 'DMart', ['family']),
        expense(addDays(prevMonthStart, 6), 920, 'Food & dining', 'upi', 'Truffles', ['personal']),
        expense(addDays(prevMonthStart, 8), 2100, 'Utilities', 'upi', 'BESCOM', ['bill']),
        expense(addDays(prevMonthStart, 9), 1499, 'Utilities', 'upi', 'ACT Fibernet', ['bill']),
        expense(addDays(prevMonthStart, 12), 5400, 'Shopping', 'credit', 'Amazon', ['personal'], hdfc),
        expense(addDays(prevMonthStart, 14), 760, 'Transport', 'upi', 'Uber', ['work']),
        expense(addDays(prevMonthStart, 18), 13400, 'EMI / Loans', 'upi', 'HDFC Bank', ['bill']),
        expense(addDays(prevMonthStart, 21), 1890, 'Health', 'debit', 'Cult.fit', ['personal']),
        expense(addDays(prevMonthStart, 24), 499, 'Subscriptions', 'credit', 'Disney+ Hotstar', ['personal'], icici),
        ...[-2, -3, -4, -5].flatMap((delta) => {
          const start = startOfMonth(addMonths(`${month}-01`, delta))
          return [
            expense(addDays(start, 2), 28000, 'Rent', 'upi', 'Landlord', ['family', 'bill']),
            expense(addDays(start, 6), 1800 + Math.abs(delta) * 120, 'Groceries', 'upi', 'DMart', ['family']),
            expense(addDays(start, 11), 900 + Math.abs(delta) * 80, 'Food & dining', 'upi', 'Local cafe', ['personal']),
            expense(addDays(start, 16), 2200, 'Utilities', 'upi', 'BESCOM', ['bill']),
            expense(addDays(start, 18), 13400, 'EMI / Loans', 'upi', 'HDFC Bank', ['bill']),
          ]
        }),
      ]
      await db.expenses.bulkAdd(expenses)

      await db.bills.bulkAdd([
        bill('House rent', 28000, 'Rent', 'monthly', 5, addDays(today, 12), 'upi'),
        bill('BESCOM electricity', 2450, 'Utilities', 'monthly', 13, addDays(today, 3), 'upi'),
        bill('ACT Fibernet', 1499, 'Utilities', 'monthly', 11, addDays(today, -1), 'upi'),
        bill('Airtel postpaid', 799, 'Utilities', 'monthly', 20, addDays(today, 8), 'upi'),
        bill('Netflix', 719, 'Subscriptions', 'monthly', 14, addDays(today, 4), 'credit', icici),
        bill('Spotify', 199, 'Subscriptions', 'monthly', 5, addDays(today, 16), 'credit', icici),
        bill('Health insurance', 18600, 'Health', 'yearly', 22, addMonths(today, 2), 'debit'),
        bill('Society maintenance', 4200, 'Rent', 'quarterly', 1, addDays(today, 9), 'upi'),
      ])

      await db.cardPayments.bulkAdd([
        { id: uid(), cardId: hdfc, amount: 18000, date: isoDaysAgo(today, 18), notes: 'Statement payment' },
        { id: uid(), cardId: icici, amount: 9000, date: isoDaysAgo(today, 12), notes: 'Partial payment' },
      ])

      const monthlySpend = expenses
        .filter((row) => row.date.startsWith(month))
        .reduce((sum, row) => sum + row.amount, 0)
      const target = emergencyTarget(monthlySpend || 65000, 6)

      await db.goals.bulkAdd([
        {
          id: emergencyId,
          name: 'Emergency fund',
          kind: 'emergency',
          targetAmount: target,
          targetDate: addMonths(today, 10),
          currentAmount: 145000,
          notes: 'Six months of living costs',
        },
        {
          id: laptopId,
          name: 'MacBook upgrade',
          kind: 'goal',
          targetAmount: 180000,
          targetDate: addMonths(today, 5),
          currentAmount: 72000,
          notes: 'Work machine refresh',
        },
        {
          id: tripId,
          name: 'Goa with family',
          kind: 'goal',
          targetAmount: 60000,
          targetDate: addMonths(today, 3),
          currentAmount: 18500,
          notes: 'December travel buffer',
        },
      ])

      await db.contributions.bulkAdd([
        { id: uid(), goalId: emergencyId, amount: 15000, date: isoDaysAgo(today, 10), notes: 'Salary sweep' },
        { id: uid(), goalId: laptopId, amount: 8000, date: isoDaysAgo(today, 10), notes: 'Freelance allocation' },
        { id: uid(), goalId: tripId, amount: 3500, date: isoDaysAgo(today, 6), notes: 'Monthly top-up' },
      ])

      await db.budgets.bulkAdd([
        budget(month, 'Food & dining', 8000),
        budget(month, 'Groceries', 7000),
        budget(month, 'Transport', 4000),
        budget(month, 'Shopping', 6000),
        budget(month, 'Entertainment', 2500),
        budget(month, 'Utilities', 5000),
        budget(month, 'Subscriptions', 1500),
      ])

      await db.loans.add({
        id: bikeLoan,
        name: 'Bike loan',
        lender: 'HDFC Bank',
        principal: 180000,
        remaining: 86400,
        emi: 13400,
        interestRate: 11.5,
        tenureMonths: 24,
        startDate: addMonths(today, -8),
        nextDueDate: addDays(today, 7),
        notes: 'Honda Activa EMI',
      })

      await db.assets.bulkAdd([
        { id: uid(), name: 'HDFC savings', type: 'Savings account', value: 96500, notes: 'Salary account buffer' },
        { id: uid(), name: 'Axis FD', type: 'Fixed deposit', value: 150000, notes: 'Matures next year' },
        { id: uid(), name: 'Nifty index fund', type: 'Mutual fund', value: 214000, notes: 'SIP corpus' },
        { id: uid(), name: 'Gold coins', type: 'Gold', value: 48000, notes: 'Family gold' },
      ])

      await db.settings.put({
        ...settings,
        name: 'Madhan',
        currency: 'INR',
        openingBalance: 54000,
        emergencyFundMonths: 6,
        onboardingComplete: true,
        demoLoaded: true,
      })
    },
  )
}

function income(
  date: string,
  amount: number,
  category: string,
  source: string,
  notes: string,
  tags: string[],
): Income {
  return { id: uid(), amount, date, category, source, notes, tags, createdAt: new Date().toISOString() }
}

function expense(
  date: string,
  amount: number,
  category: string,
  paymentMethod: PaymentMethod,
  merchant: string,
  tags: string[],
  cardId?: string,
): Expense {
  return {
    id: uid(),
    amount,
    date,
    category,
    paymentMethod,
    merchant,
    notes: '',
    tags,
    cardId,
    createdAt: new Date().toISOString(),
  }
}

function bill(
  name: string,
  amount: number,
  category: string,
  frequency: 'monthly' | 'quarterly' | 'yearly',
  dueDay: number,
  nextDueDate: string,
  paymentMethod: PaymentMethod,
  cardId?: string,
) {
  return {
    id: uid(),
    name,
    amount,
    category,
    frequency,
    dueDay,
    nextDueDate,
    paymentMethod,
    cardId,
    notes: '',
    active: true,
  }
}

function budget(month: string, category: string, amount: number) {
  return { id: uid(), category, month, amount }
}
