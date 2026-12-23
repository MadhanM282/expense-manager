import {  useState , type FormEvent } from 'react'
import { db, softDelete } from '../db/database'
import { EXPENSE_CATEGORIES } from '../db/types'
import { useFinance } from '../context/FinanceContext'
import { budgetProgress, sumByCategory } from '../lib/budgets'
import { uid } from '../lib/id'
import { formatMoney, parseAmount } from '../lib/money'
import { Button, Card, EmptyState, Field, Input, PageHeader, ProgressBar, Select, Sheet } from '../components/ui'

export function BudgetsPage() {
  const { budgets, expenses, month, settings } = useFinance()
  const [open, setOpen] = useState(false)
  const monthBudgets = budgets.filter((budget) => budget.month === month)
  const spent = sumByCategory(expenses.filter((expense) => expense.date.startsWith(month)))

  return (
    <div>
      <PageHeader
        title="Budgets"
        subtitle="Monthly limits by category, with warnings at 80%."
        action={<Button onClick={() => setOpen(true)}>Add</Button>}
      />
      {monthBudgets.length === 0 ? (
        <EmptyState title="No budgets this month" body="Set a limit for food, transport, or shopping." />
      ) : (
        <div className="space-y-3">
          {monthBudgets.map((budget) => {
            const progress = budgetProgress(spent[budget.category] ?? 0, budget.amount)
            return (
              <Card key={budget.id}>
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{budget.category}</p>
                  <p className="text-sm tabular">
                    {formatMoney(progress.spent, settings.currency)} / {formatMoney(progress.limit, settings.currency)}
                  </p>
                </div>
                <div className="mt-3">
                  <ProgressBar
                    value={progress.percent}
                    tone={progress.status === 'over' ? 'danger' : progress.status === 'warning' ? 'amber' : 'accent'}
                  />
                </div>
                <p className="mt-2 text-xs text-[var(--muted)]">
                  {progress.status === 'over'
                    ? 'Over budget'
                    : progress.status === 'warning'
                      ? 'Approaching the limit'
                      : `${formatMoney(progress.remaining, settings.currency)} left`}
                </p>
                <button className="mt-2 text-xs text-[var(--danger)]" onClick={() => void softDelete('budgets', budget.id)}>
                  Remove
                </button>
              </Card>
            )
          })}
        </div>
      )}
      <Sheet open={open} title="Add budget" onClose={() => setOpen(false)}>
        <BudgetForm onDone={() => setOpen(false)} />
      </Sheet>
    </div>
  )
}

function BudgetForm({ onDone }: { onDone: () => void }) {
  const { month } = useFinance()
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0])
  const [amount, setAmount] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = parseAmount(amount)
    if (!parsed) return
    await db.budgets.add({ id: uid(), category, month, amount: parsed })
    onDone()
  }
  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <Field label="Category">
        <Select value={category} onChange={(event) => setCategory(event.target.value)}>
          {EXPENSE_CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </Select>
      </Field>
      <Field label="Monthly limit">
        <Input value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      <Button className="w-full" type="submit">
        Save budget
      </Button>
    </form>
  )
}
