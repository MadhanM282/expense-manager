import {  useState , type FormEvent } from 'react'
import { db, softDelete } from '../db/database'
import { payBill } from '../db/repo'
import { EXPENSE_CATEGORIES, PAYMENT_METHODS, type Bill, type PaymentMethod } from '../db/types'
import { useFinance } from '../context/FinanceContext'
import { diffDays, formatDisplayDate } from '../lib/dates'
import { uid } from '../lib/id'
import { formatMoney, parseAmount } from '../lib/money'
import { firstDueOnOrAfter, type Frequency } from '../lib/recurring'
import { Button, Card, EmptyState, Field, Input, PageHeader, Select, Sheet } from '../components/ui'

export function BillsPage() {
  const { bills, settings, today } = useFinance()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Bill | null>(null)
  const sorted = [...bills].sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate))

  return (
    <div>
      <PageHeader
        title="Bills"
        subtitle="Rent, utilities, OTT, and other recurring dues."
        action={<Button onClick={() => setOpen(true)}>Add</Button>}
      />
      {sorted.length === 0 ? (
        <EmptyState title="No bills yet" body="Add rent, electricity, internet, or a subscription." />
      ) : (
        <div className="space-y-3">
          {sorted.map((bill) => {
            const days = diffDays(today, bill.nextDueDate)
            return (
              <Card key={bill.id}>
                <div className="flex items-start justify-between gap-3">
                  <button className="text-left" onClick={() => setEditing(bill)}>
                    <p className="font-semibold">{bill.name}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {bill.frequency} · due {formatDisplayDate(bill.nextDueDate)}
                      {days < 0 ? ' · overdue' : days <= 5 ? ` · in ${days}d` : ''}
                    </p>
                  </button>
                  <p className="font-semibold tabular">{formatMoney(bill.amount, settings.currency)}</p>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button onClick={() => void payBill(bill, today)}>Mark paid</Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      if (confirm('Delete this bill?')) void softDelete('bills', bill.id)
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      <Sheet open={open || Boolean(editing)} title={editing ? 'Edit bill' : 'Add bill'} onClose={() => { setOpen(false); setEditing(null) }}>
        <BillForm initial={editing ?? undefined} onDone={() => { setOpen(false); setEditing(null) }} />
      </Sheet>
    </div>
  )
}

function BillForm({ initial, onDone }: { initial?: Bill; onDone: () => void }) {
  const { today, cards } = useFinance()
  const [name, setName] = useState(initial?.name ?? '')
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [category, setCategory] = useState(initial?.category ?? 'Utilities')
  const [frequency, setFrequency] = useState<Frequency>(initial?.frequency ?? 'monthly')
  const [dueDay, setDueDay] = useState(String(initial?.dueDay ?? 5))
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initial?.paymentMethod ?? 'upi')
  const [cardId, setCardId] = useState(initial?.cardId ?? cards[0]?.id ?? '')

  async function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = parseAmount(amount)
    const day = Number(dueDay)
    if (!name || !parsed || !day) return
    const payload: Bill = {
      id: initial?.id ?? uid(),
      name,
      amount: parsed,
      category,
      frequency,
      dueDay: day,
      nextDueDate: initial?.nextDueDate ?? firstDueOnOrAfter(today, day, frequency),
      paymentMethod,
      cardId: paymentMethod === 'credit' ? cardId : undefined,
      notes: initial?.notes ?? '',
      active: true,
      lastPaidDate: initial?.lastPaidDate,
    }
    await db.bills.put(payload)
    onDone()
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <Field label="Name">
        <Input value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Amount">
        <Input value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      <Field label="Category">
        <Select value={category} onChange={(event) => setCategory(event.target.value)}>
          {EXPENSE_CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </Select>
      </Field>
      <Field label="Frequency">
        <Select value={frequency} onChange={(event) => setFrequency(event.target.value as Frequency)}>
          <option value="monthly">Monthly</option>
          <option value="quarterly">Quarterly</option>
          <option value="yearly">Yearly</option>
        </Select>
      </Field>
      <Field label="Due day">
        <Input value={dueDay} onChange={(event) => setDueDay(event.target.value)} inputMode="numeric" />
      </Field>
      <Field label="Payment method">
        <Select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}>
          {PAYMENT_METHODS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </Select>
      </Field>
      {paymentMethod === 'credit' ? (
        <Field label="Card">
          <Select value={cardId} onChange={(event) => setCardId(event.target.value)}>
            {cards.map((card) => (
              <option key={card.id} value={card.id}>
                {card.name}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      <Button className="w-full" type="submit">
        Save bill
      </Button>
    </form>
  )
}
