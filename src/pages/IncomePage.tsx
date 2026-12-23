import {  useState , type FormEvent } from 'react'
import { db, softDelete } from '../db/database'
import { logRecurringIncome } from '../db/repo'
import type { Income, RecurringIncome } from '../db/types'
import { useFinance } from '../context/FinanceContext'
import { formatDisplayDate } from '../lib/dates'
import { uid } from '../lib/id'
import { formatMoney, parseAmount } from '../lib/money'
import { IncomeForm } from '../components/IncomeForm'
import { Button, Card, EmptyState, Field, Input, PageHeader, Select, Sheet } from '../components/ui'

export function IncomePage() {
  const { incomes, recurringIncomes, settings, today } = useFinance()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Income | null>(null)
  const [recurringOpen, setRecurringOpen] = useState(false)

  return (
    <div className="space-y-4">
      <PageHeader
        title="Income"
        subtitle="Salary, cash received, freelance, refunds, and gifts."
        action={<Button onClick={() => setAdding(true)}>Add</Button>}
      />
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Recurring income</h2>
          <Button variant="secondary" onClick={() => setRecurringOpen(true)}>
            New
          </Button>
        </div>
        <div className="space-y-3">
          {recurringIncomes.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium">{item.source}</p>
                <p className="text-xs text-[var(--muted)]">
                  {item.category} · {item.frequency} · next {formatDisplayDate(item.nextDate)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold tabular">{formatMoney(item.amount, settings.currency)}</p>
                <button className="text-xs text-[var(--accent)]" onClick={() => void logRecurringIncome(item, today)}>
                  Log now
                </button>
              </div>
            </div>
          ))}
          {recurringIncomes.length === 0 ? <p className="text-sm text-[var(--muted)]">No recurring income yet.</p> : null}
        </div>
      </Card>
      {incomes.length === 0 ? (
        <EmptyState title="No income logged" body="Add salary or cash received to start the ledger." />
      ) : (
        incomes.map((income) => (
          <Card key={income.id} className="flex items-start justify-between gap-3">
            <button className="text-left" onClick={() => setEditing(income)}>
              <p className="font-medium">{income.source || income.category}</p>
              <p className="text-xs text-[var(--muted)]">
                {formatDisplayDate(income.date)} · {income.category}
              </p>
            </button>
            <div className="text-right">
              <p className="font-semibold tabular">{formatMoney(income.amount, settings.currency)}</p>
              <button
                className="mt-2 text-xs text-[var(--danger)]"
                onClick={() => {
                  if (confirm('Delete this income?')) void softDelete('incomes', income.id)
                }}
              >
                Delete
              </button>
            </div>
          </Card>
        ))
      )}
      <Sheet open={adding} title="Add income" onClose={() => setAdding(false)}>
        <IncomeForm onDone={() => setAdding(false)} />
      </Sheet>
      <Sheet open={Boolean(editing)} title="Edit income" onClose={() => setEditing(null)}>
        {editing ? <IncomeForm initial={editing} onDone={() => setEditing(null)} /> : null}
      </Sheet>
      <Sheet open={recurringOpen} title="Recurring income" onClose={() => setRecurringOpen(false)}>
        <RecurringForm onDone={() => setRecurringOpen(false)} />
      </Sheet>
    </div>
  )
}

function RecurringForm({ onDone }: { onDone: () => void }) {
  const { today } = useFinance()
  const [amount, setAmount] = useState('')
  const [source, setSource] = useState('')
  const [category, setCategory] = useState('Salary')
  const [frequency, setFrequency] = useState<RecurringIncome['frequency']>('monthly')
  const [nextDate, setNextDate] = useState(today)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = parseAmount(amount)
    if (!parsed) return
    await db.recurringIncomes.add({
      id: uid(),
      amount: parsed,
      source,
      category,
      frequency,
      nextDate,
      notes: '',
      active: true,
    })
    onDone()
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <Field label="Amount">
        <Input value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      <Field label="Source">
        <Input value={source} onChange={(event) => setSource(event.target.value)} />
      </Field>
      <Field label="Category">
        <Input value={category} onChange={(event) => setCategory(event.target.value)} />
      </Field>
      <Field label="Frequency">
        <Select value={frequency} onChange={(event) => setFrequency(event.target.value as RecurringIncome['frequency'])}>
          <option value="monthly">Monthly</option>
          <option value="quarterly">Quarterly</option>
          <option value="yearly">Yearly</option>
        </Select>
      </Field>
      <Field label="Next date">
        <Input type="date" value={nextDate} onChange={(event) => setNextDate(event.target.value)} />
      </Field>
      <Button className="w-full" type="submit">
        Save recurring income
      </Button>
    </form>
  )
}
