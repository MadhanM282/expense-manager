import {  useMemo, useState , type FormEvent } from 'react'
import { db, softDelete } from '../db/database'
import { payCard } from '../db/repo'
import type { CreditCard } from '../db/types'
import { useFinance } from '../context/FinanceContext'
import { uid } from '../lib/id'
import { formatMoney, parseAmount } from '../lib/money'
import { compareStrategies, simulatePayoff, utilization } from '../lib/payoff'
import { Button, Card, EmptyState, Field, Input, PageHeader, ProgressBar, Sheet } from '../components/ui'

export function CardsPage() {
  const { cards, settings, today } = useFinance()
  const [open, setOpen] = useState(false)
  const [paying, setPaying] = useState<CreditCard | null>(null)
  const [editing, setEditing] = useState<CreditCard | null>(null)
  const [payment, setPayment] = useState('5000')
  const [budget, setBudget] = useState('12000')
  const selected = cards[0]
  const payoff = selected ? simulatePayoff(selected.balance, selected.apr, parseAmount(payment) ?? 0) : null
  const strategies = useMemo(
    () =>
      compareStrategies(
        cards.map((card) => ({
          id: card.id,
          name: card.name,
          balance: card.balance,
          apr: card.apr,
          minimumDue: card.minimumDue,
        })),
        parseAmount(budget) ?? 0,
      ),
    [cards, budget],
  )

  return (
    <div className="space-y-4">
      <PageHeader
        title="Credit cards"
        subtitle="Limits, utilization, payments, and payoff plans."
        action={<Button onClick={() => setOpen(true)}>Add</Button>}
      />
      {cards.length === 0 ? (
        <EmptyState title="No cards yet" body="Add a card to track balance, due dates, and APR." />
      ) : (
        cards.map((card) => {
          const used = utilization(card.balance, card.limit)
          return (
            <Card key={card.id}>
              <div className="flex items-start justify-between gap-3">
                <button className="text-left" onClick={() => setEditing(card)}>
                  <p className="font-semibold">{card.name}</p>
                  <p className="text-xs text-[var(--muted)]">
                    •••• {card.last4} · statement {card.statementDay} · due {card.dueDay} · APR {card.apr}%
                  </p>
                </button>
                <p className="font-semibold tabular">{formatMoney(card.balance, settings.currency)}</p>
              </div>
              <div className="mt-3">
                <ProgressBar value={used * 100} tone={used >= 0.7 ? 'danger' : used >= 0.3 ? 'amber' : 'accent'} />
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {Math.round(used * 100)}% of {formatMoney(card.limit, settings.currency)} · min due{' '}
                  {formatMoney(card.minimumDue, settings.currency)}
                </p>
              </div>
              <div className="mt-3 flex gap-2">
                <Button onClick={() => setPaying(card)}>Log payment</Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (confirm('Delete this card?')) void softDelete('cards', card.id)
                  }}
                >
                  Delete
                </Button>
              </div>
            </Card>
          )
        })
      )}

      {selected ? (
        <Card>
          <h2 className="font-semibold">Payoff calculator · {selected.name}</h2>
          <Field label="Monthly payment">
            <Input value={payment} onChange={(event) => setPayment(event.target.value)} />
          </Field>
          {payoff ? (
            <p className="mt-3 text-sm">
              {payoff.feasible
                ? `${payoff.months} months · interest ${formatMoney(payoff.totalInterest, settings.currency)}`
                : payoff.reason}
            </p>
          ) : null}
        </Card>
      ) : null}

      {cards.length > 0 ? (
        <Card>
          <h2 className="font-semibold">Avalanche vs snowball</h2>
          <Field label="Monthly budget across cards">
            <Input value={budget} onChange={(event) => setBudget(event.target.value)} />
          </Field>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[strategies.avalanche, strategies.snowball].map((strategy) => (
              <div key={strategy.name} className="rounded-2xl bg-[var(--bg-soft)] p-3">
                <p className="font-semibold capitalize">{strategy.name}</p>
                <p className="text-xs text-[var(--muted)]">{strategy.order.join(' → ')}</p>
                <p className="mt-2 text-sm">
                  {strategy.feasible
                    ? `${strategy.months} months · ${formatMoney(strategy.totalInterest, settings.currency)} interest`
                    : strategy.reason}
                </p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <Sheet open={open || Boolean(editing)} title={editing ? 'Edit card' : 'Add card'} onClose={() => { setOpen(false); setEditing(null) }}>
        <CardForm initial={editing ?? undefined} onDone={() => { setOpen(false); setEditing(null) }} />
      </Sheet>
      <Sheet open={Boolean(paying)} title="Log card payment" onClose={() => setPaying(null)}>
        {paying ? <PaymentForm card={paying} today={today} onDone={() => setPaying(null)} /> : null}
      </Sheet>
    </div>
  )
}

function CardForm({ initial, onDone }: { initial?: CreditCard; onDone: () => void }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [last4, setLast4] = useState(initial?.last4 ?? '')
  const [limit, setLimit] = useState(initial ? String(initial.limit) : '')
  const [balance, setBalance] = useState(initial ? String(initial.balance) : '0')
  const [statementDay, setStatementDay] = useState(String(initial?.statementDay ?? 1))
  const [dueDay, setDueDay] = useState(String(initial?.dueDay ?? 20))
  const [minimumDue, setMinimumDue] = useState(initial ? String(initial.minimumDue) : '')
  const [apr, setApr] = useState(initial ? String(initial.apr) : '36')

  async function submit(event: FormEvent) {
    event.preventDefault()
    await db.cards.put({
      id: initial?.id ?? uid(),
      name,
      last4,
      limit: parseAmount(limit) ?? 0,
      balance: parseAmount(balance) ?? 0,
      statementDay: Number(statementDay),
      dueDay: Number(dueDay),
      minimumDue: parseAmount(minimumDue) ?? 0,
      apr: parseAmount(apr) ?? 0,
      notes: initial?.notes ?? '',
    })
    onDone()
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <Field label="Name"><Input value={name} onChange={(event) => setName(event.target.value)} /></Field>
      <Field label="Last 4"><Input value={last4} onChange={(event) => setLast4(event.target.value)} /></Field>
      <Field label="Limit"><Input value={limit} onChange={(event) => setLimit(event.target.value)} /></Field>
      <Field label="Balance"><Input value={balance} onChange={(event) => setBalance(event.target.value)} /></Field>
      <Field label="Statement day"><Input value={statementDay} onChange={(event) => setStatementDay(event.target.value)} /></Field>
      <Field label="Due day"><Input value={dueDay} onChange={(event) => setDueDay(event.target.value)} /></Field>
      <Field label="Minimum due"><Input value={minimumDue} onChange={(event) => setMinimumDue(event.target.value)} /></Field>
      <Field label="APR %"><Input value={apr} onChange={(event) => setApr(event.target.value)} /></Field>
      <Button className="w-full" type="submit">Save card</Button>
    </form>
  )
}

function PaymentForm({ card, today, onDone }: { card: CreditCard; today: string; onDone: () => void }) {
  const [amount, setAmount] = useState(String(card.minimumDue || ''))
  const [date, setDate] = useState(today)
  async function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = parseAmount(amount)
    if (!parsed) return
    await payCard(card, parsed, date, 'Card payment')
    onDone()
  }
  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <Field label="Amount"><Input value={amount} onChange={(event) => setAmount(event.target.value)} /></Field>
      <Field label="Date"><Input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></Field>
      <Button className="w-full" type="submit">Save payment</Button>
    </form>
  )
}
