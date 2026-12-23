import {  useState , type FormEvent } from 'react'
import { db, softDelete } from '../db/database'
import { contributeToGoal } from '../db/repo'
import type { SavingsGoal } from '../db/types'
import { useFinance } from '../context/FinanceContext'
import { formatDisplayDate } from '../lib/dates'
import { uid } from '../lib/id'
import { formatMoney, parseAmount } from '../lib/money'
import { emergencyTarget } from '../lib/summary'
import { Button, Card, Field, Input, PageHeader, ProgressBar, Sheet } from '../components/ui'

export function SavingsPage() {
  const { goals, settings, monthExpenseTotal } = useFinance()
  const [open, setOpen] = useState(false)
  const [funding, setFunding] = useState<SavingsGoal | null>(null)
  const emergency = goals.find((goal) => goal.kind === 'emergency')
  const target = emergency?.targetAmount || emergencyTarget(monthExpenseTotal, settings.emergencyFundMonths)
  const current = emergency?.currentAmount ?? 0
  const ratio = target > 0 ? (current / target) * 100 : 0

  return (
    <div className="space-y-4">
      <PageHeader
        title="Savings"
        subtitle="Emergency fund and dated goals."
        action={<Button onClick={() => setOpen(true)}>Add goal</Button>}
      />
      <Card>
        <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Emergency fund</p>
        <p className="mt-1 text-2xl font-semibold tabular">
          {formatMoney(current, settings.currency)} / {formatMoney(target, settings.currency)}
        </p>
        <p className="mt-1 text-sm text-[var(--muted)]">{settings.emergencyFundMonths} months of expenses</p>
        <div className="mt-3">
          <ProgressBar value={ratio} tone={ratio < 50 ? 'amber' : 'accent'} />
        </div>
        {emergency ? (
          <Button className="mt-3" onClick={() => setFunding(emergency)}>
            Contribute
          </Button>
        ) : (
          <Button
            className="mt-3"
            onClick={() =>
              void db.goals.add({
                id: uid(),
                name: 'Emergency fund',
                kind: 'emergency',
                targetAmount: target,
                targetDate: '',
                currentAmount: 0,
                notes: '',
              })
            }
          >
            Create emergency fund
          </Button>
        )}
      </Card>
      {goals
        .filter((goal) => goal.kind === 'goal')
        .map((goal) => {
          const percent = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0
          return (
            <Card key={goal.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{goal.name}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {goal.targetDate ? `Target ${formatDisplayDate(goal.targetDate)}` : 'No date'}
                  </p>
                </div>
                <p className="font-semibold tabular">{Math.round(percent)}%</p>
              </div>
              <p className="mt-2 text-sm">
                {formatMoney(goal.currentAmount, settings.currency)} of {formatMoney(goal.targetAmount, settings.currency)}
              </p>
              <div className="mt-2">
                <ProgressBar value={percent} />
              </div>
              <div className="mt-3 flex gap-2">
                <Button onClick={() => setFunding(goal)}>Contribute</Button>
                <Button variant="ghost" onClick={() => void softDelete('goals', goal.id)}>
                  Delete
                </Button>
              </div>
            </Card>
          )
        })}
      <Sheet open={open} title="New savings goal" onClose={() => setOpen(false)}>
        <GoalForm onDone={() => setOpen(false)} />
      </Sheet>
      <Sheet open={Boolean(funding)} title="Add contribution" onClose={() => setFunding(null)}>
        {funding ? <ContributeForm goal={funding} onDone={() => setFunding(null)} /> : null}
      </Sheet>
    </div>
  )
}

function GoalForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [targetDate, setTargetDate] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault()
    await db.goals.add({
      id: uid(),
      name,
      kind: 'goal',
      targetAmount: parseAmount(targetAmount) ?? 0,
      targetDate,
      currentAmount: 0,
      notes: '',
    })
    onDone()
  }
  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <Field label="Name"><Input value={name} onChange={(event) => setName(event.target.value)} /></Field>
      <Field label="Target amount"><Input value={targetAmount} onChange={(event) => setTargetAmount(event.target.value)} /></Field>
      <Field label="Target date"><Input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} /></Field>
      <Button className="w-full" type="submit">Save goal</Button>
    </form>
  )
}

function ContributeForm({ goal, onDone }: { goal: SavingsGoal; onDone: () => void }) {
  const { today } = useFinance()
  const [amount, setAmount] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = parseAmount(amount)
    if (!parsed) return
    await contributeToGoal(goal, parsed, today, 'Contribution')
    onDone()
  }
  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <Field label="Amount"><Input value={amount} onChange={(event) => setAmount(event.target.value)} /></Field>
      <Button className="w-full" type="submit">Save contribution</Button>
    </form>
  )
}
