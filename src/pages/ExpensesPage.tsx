import { useMemo, useState } from 'react'
import { EXPENSE_CATEGORIES, PAYMENT_METHODS, type Expense, type PaymentMethod } from '../db/types'
import { deleteExpense } from '../db/repo'
import { useFinance } from '../context/FinanceContext'
import { formatDisplayDate } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { ExpenseForm } from '../components/ExpenseForm'
import { Button, Card, Chip, EmptyState, Input, PageHeader, Select, Sheet } from '../components/ui'

export function ExpensesPage() {
  const { expenses, settings } = useFinance()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [method, setMethod] = useState<'all' | PaymentMethod>('all')
  const [editing, setEditing] = useState<Expense | null>(null)
  const [adding, setAdding] = useState(false)

  const filtered = useMemo(() => {
    return expenses.filter((expense) => {
      const haystack = `${expense.merchant} ${expense.notes} ${expense.category} ${expense.tags.join(' ')}`.toLowerCase()
      if (query && !haystack.includes(query.toLowerCase())) return false
      if (category !== 'all' && expense.category !== category) return false
      if (method !== 'all' && expense.paymentMethod !== method) return false
      return true
    })
  }, [expenses, query, category, method])

  return (
    <div>
      <PageHeader
        title="Expenses"
        subtitle="Search, filter, edit, or delete daily spends."
        action={
          <Button onClick={() => setAdding(true)} className="max-sm:hidden">
            Add
          </Button>
        }
      />
      <div className="mb-3 space-y-2">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search merchant, notes, tags" />
        <div className="grid grid-cols-2 gap-2">
          <Select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="all">All categories</option>
            {EXPENSE_CATEGORIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
          <Select value={method} onChange={(event) => setMethod(event.target.value as 'all' | PaymentMethod)}>
            <option value="all">All methods</option>
            {PAYMENT_METHODS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </Select>
        </div>
      </div>
      {filtered.length === 0 ? (
        <EmptyState
          title="No expenses match"
          body="Add a spend with the plus button, or clear the filters."
          action={<Button onClick={() => setAdding(true)}>Add expense</Button>}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((expense) => (
            <Card key={expense.id} className="flex items-start justify-between gap-3">
              <button className="min-w-0 flex-1 text-left" onClick={() => setEditing(expense)}>
                <p className="truncate font-medium">{expense.merchant || expense.category}</p>
                <p className="text-xs text-[var(--muted)]">
                  {formatDisplayDate(expense.date)} · {expense.category} · {expense.paymentMethod.toUpperCase()}
                </p>
                {expense.tags.length ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {expense.tags.map((tag) => (
                      <Chip key={tag}>{tag}</Chip>
                    ))}
                  </div>
                ) : null}
              </button>
              <div className="text-right">
                <p className="font-semibold tabular">{formatMoney(expense.amount, settings.currency)}</p>
                <button
                  className="mt-2 text-xs text-[var(--danger)]"
                  onClick={() => {
                    if (confirm('Delete this expense?')) void deleteExpense(expense.id)
                  }}
                >
                  Delete
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Sheet open={adding} title="Add expense" onClose={() => setAdding(false)}>
        <ExpenseForm onDone={() => setAdding(false)} />
      </Sheet>
      <Sheet open={Boolean(editing)} title="Edit expense" onClose={() => setEditing(null)}>
        {editing ? <ExpenseForm initial={editing} onDone={() => setEditing(null)} /> : null}
      </Sheet>
    </div>
  )
}
