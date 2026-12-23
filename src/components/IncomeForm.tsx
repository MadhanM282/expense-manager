import {  useState , type FormEvent } from 'react'
import { INCOME_CATEGORIES, type Income } from '../db/types'
import { saveIncome } from '../db/repo'
import { parseAmount } from '../lib/money'
import { useFinance } from '../context/FinanceContext'
import { Button, Chip, Field, Input, TextArea } from './ui'

export function IncomeForm({ initial, onDone }: { initial?: Income; onDone: () => void }) {
  const { today, tags } = useFinance()
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [category, setCategory] = useState(initial?.category ?? 'Salary')
  const [source, setSource] = useState(initial?.source ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [date, setDate] = useState(initial?.date ?? today)
  const [selectedTags, setSelectedTags] = useState<string[]>(initial?.tags ?? [])
  const [error, setError] = useState('')

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const parsed = parseAmount(amount)
    if (parsed == null || parsed <= 0) {
      setError('Enter an amount greater than zero.')
      return
    }
    await saveIncome({
      id: initial?.id,
      amount: parsed,
      date,
      category,
      source,
      notes,
      tags: selectedTags,
      recurringId: initial?.recurringId,
    })
    onDone()
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void onSubmit(event)}>
      <Field label="Amount">
        <Input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-2">
        {INCOME_CATEGORIES.map((item) => (
          <Chip key={item} active={category === item} onClick={() => setCategory(item)}>
            {item}
          </Chip>
        ))}
      </div>
      <Field label="Source">
        <Input value={source} onChange={(event) => setSource(event.target.value)} placeholder="Employer, client, bank" />
      </Field>
      <Field label="Date">
        <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      </Field>
      <Field label="Notes">
        <TextArea value={notes} onChange={(event) => setNotes(event.target.value)} />
      </Field>
      {tags.length ? (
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
      ) : null}
      {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
      <Button className="w-full" type="submit">
        {initial ? 'Save income' : 'Add income'}
      </Button>
    </form>
  )
}
