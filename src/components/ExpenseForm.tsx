import {  useState , type FormEvent } from 'react'
import { EXPENSE_CATEGORIES, PAYMENT_METHODS, type Expense, type PaymentMethod } from '../db/types'
import { saveExpense } from '../db/repo'
import { parseAmount } from '../lib/money'
import { useFinance } from '../context/FinanceContext'
import { Button, Chip, Field, Input, Select, TextArea } from './ui'

export function ExpenseForm({
  initial,
  onDone,
}: {
  initial?: Expense
  onDone: () => void
}) {
  const { today, cards, tags } = useFinance()
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [category, setCategory] = useState(initial?.category ?? 'Food & dining')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initial?.paymentMethod ?? 'upi')
  const [merchant, setMerchant] = useState(initial?.merchant ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [date, setDate] = useState(initial?.date ?? today)
  const [cardId, setCardId] = useState(initial?.cardId ?? cards[0]?.id ?? '')
  const [selectedTags, setSelectedTags] = useState<string[]>(initial?.tags ?? [])
  const [error, setError] = useState('')

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const parsed = parseAmount(amount)
    if (parsed == null || parsed <= 0) {
      setError('Enter an amount greater than zero.')
      return
    }
    if (paymentMethod === 'credit' && !cardId) {
      setError('Choose a credit card for this expense.')
      return
    }
    await saveExpense({
      id: initial?.id,
      amount: parsed,
      date,
      category,
      paymentMethod,
      merchant,
      notes,
      tags: selectedTags,
      cardId: paymentMethod === 'credit' ? cardId : undefined,
      billId: initial?.billId,
      loanId: initial?.loanId,
    })
    onDone()
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void onSubmit(event)}>
      <Field label="Amount">
        <Input
          inputMode="decimal"
          autoFocus
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="0"
          className="text-2xl font-semibold"
        />
      </Field>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Category</p>
        <div className="flex flex-wrap gap-2">
          {EXPENSE_CATEGORIES.map((item) => (
            <Chip key={item} active={category === item} onClick={() => setCategory(item)}>
              {item}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Paid with</p>
        <div className="flex flex-wrap gap-2">
          {PAYMENT_METHODS.map((item) => (
            <Chip key={item.id} active={paymentMethod === item.id} onClick={() => setPaymentMethod(item.id)}>
              {item.label}
            </Chip>
          ))}
        </div>
      </div>
      {paymentMethod === 'credit' ? (
        <Field label="Card">
          <Select value={cardId} onChange={(event) => setCardId(event.target.value)}>
            {cards.map((card) => (
              <option key={card.id} value={card.id}>
                {card.name} · {card.last4}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      <Field label="Merchant">
        <Input value={merchant} onChange={(event) => setMerchant(event.target.value)} placeholder="Swiggy, Metro, DMart" />
      </Field>
      <Field label="Date">
        <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      </Field>
      <Field label="Notes">
        <TextArea value={notes} onChange={(event) => setNotes(event.target.value)} />
      </Field>
      {tags.length ? (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Tags</p>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Chip
                key={tag.id}
                active={selectedTags.includes(tag.name)}
                onClick={() =>
                  setSelectedTags((current) =>
                    current.includes(tag.name) ? current.filter((item) => item !== tag.name) : [...current, tag.name],
                  )
                }
              >
                {tag.name}
              </Chip>
            ))}
          </div>
        </div>
      ) : null}
      {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
      <Button className="w-full" type="submit">
        {initial ? 'Save changes' : 'Add expense'}
      </Button>
    </form>
  )
}
