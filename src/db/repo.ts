import { addMonths } from '../lib/dates'
import { uid } from '../lib/id'
import { roundMoney } from '../lib/money'
import { advanceUntilAfter, nextDueDate } from '../lib/recurring'
import { db } from './database'
import type {
  Bill,
  CardPayment,
  Contribution,
  CreditCard,
  Expense,
  Income,
  Loan,
  PaymentMethod,
  RecurringIncome,
  SavingsGoal,
} from './types'

function nowISO(): string {
  return new Date().toISOString()
}

async function adjustCardBalance(cardId: string | undefined, delta: number): Promise<void> {
  if (!cardId || delta === 0) return
  const card = await db.cards.get(cardId)
  if (!card) return
  await db.cards.update(cardId, { balance: roundMoney(Math.max(0, card.balance + delta)) })
}

export async function saveExpense(input: Omit<Expense, 'id' | 'createdAt'> & { id?: string }): Promise<void> {
  const amount = roundMoney(input.amount)
  if (input.id) {
    const previous = await db.expenses.get(input.id)
    if (previous?.paymentMethod === 'credit') {
      await adjustCardBalance(previous.cardId, -previous.amount)
    }
    await db.expenses.put({
      ...input,
      id: input.id,
      amount,
      createdAt: previous?.createdAt ?? nowISO(),
    })
  } else {
    await db.expenses.add({
      ...input,
      id: uid(),
      amount,
      createdAt: nowISO(),
    })
  }
  if (input.paymentMethod === 'credit') {
    await adjustCardBalance(input.cardId, amount)
  }
}

export async function deleteExpense(id: string): Promise<void> {
  const previous = await db.expenses.get(id)
  if (!previous) return
  if (previous.paymentMethod === 'credit') {
    await adjustCardBalance(previous.cardId, -previous.amount)
  }
  const now = new Date().toISOString()
  await db.expenses.update(id, { deletedAt: now, updatedAt: now })
}

export async function saveIncome(input: Omit<Income, 'id' | 'createdAt'> & { id?: string }): Promise<void> {
  if (input.id) {
    const previous = await db.incomes.get(input.id)
    await db.incomes.put({
      ...input,
      id: input.id,
      amount: roundMoney(input.amount),
      createdAt: previous?.createdAt ?? nowISO(),
    })
    return
  }
  await db.incomes.add({
    ...input,
    id: uid(),
    amount: roundMoney(input.amount),
    createdAt: nowISO(),
  })
}

export async function logRecurringIncome(item: RecurringIncome, date: string): Promise<void> {
  await saveIncome({
    amount: item.amount,
    date,
    category: item.category,
    source: item.source,
    notes: item.notes,
    tags: [],
    recurringId: item.id,
  })
  await db.recurringIncomes.update(item.id, {
    nextDate: nextDueDate(item.nextDate, item.frequency),
  })
}

export async function payBill(bill: Bill, date: string): Promise<void> {
  await saveExpense({
    amount: bill.amount,
    date,
    category: bill.category,
    paymentMethod: bill.paymentMethod,
    merchant: bill.name,
    notes: `Bill payment · ${bill.name}`,
    tags: ['bill'],
    cardId: bill.paymentMethod === 'credit' ? bill.cardId : undefined,
    billId: bill.id,
  })
  await db.bills.update(bill.id, {
    lastPaidDate: date,
    nextDueDate: advanceUntilAfter(bill.nextDueDate, date, bill.frequency, bill.dueDay),
  })
}

export async function payCard(card: CreditCard, amount: number, date: string, notes: string): Promise<void> {
  const payment: CardPayment = {
    id: uid(),
    cardId: card.id,
    amount: roundMoney(amount),
    date,
    notes,
  }
  await db.cardPayments.add(payment)
  await db.cards.update(card.id, { balance: roundMoney(Math.max(0, card.balance - payment.amount)) })
}

export async function contributeToGoal(goal: SavingsGoal, amount: number, date: string, notes: string): Promise<void> {
  const contribution: Contribution = {
    id: uid(),
    goalId: goal.id,
    amount: roundMoney(amount),
    date,
    notes,
  }
  await db.contributions.add(contribution)
  await db.goals.update(goal.id, { currentAmount: roundMoney(goal.currentAmount + contribution.amount) })
}

export async function payLoan(loan: Loan, date: string, method: PaymentMethod = 'upi'): Promise<void> {
  const amount = roundMoney(Math.min(loan.emi, loan.remaining || loan.emi))
  await saveExpense({
    amount,
    date,
    category: 'EMI / Loans',
    paymentMethod: method,
    merchant: loan.lender || loan.name,
    notes: `EMI · ${loan.name}`,
    tags: ['emi'],
    loanId: loan.id,
  })
  await db.loanPayments.add({
    id: uid(),
    loanId: loan.id,
    amount,
    date,
    notes: `EMI · ${loan.name}`,
  })
  await db.loans.update(loan.id, {
    remaining: roundMoney(Math.max(0, loan.remaining - amount)),
    nextDueDate: addMonths(loan.nextDueDate, 1),
  })
}

export async function dismissAlert(id: string): Promise<void> {
  await db.dismissedAlerts.put({ id })
}
