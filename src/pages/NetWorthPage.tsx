import {  useState , type FormEvent } from 'react'
import { db, softDelete } from '../db/database'
import { ASSET_TYPES } from '../db/types'
import { useFinance } from '../context/FinanceContext'
import { uid } from '../lib/id'
import { formatMoney, parseAmount } from '../lib/money'
import { Button, Card, Field, Input, PageHeader, Select, Sheet } from '../components/ui'

export function NetWorthPage() {
  const { worth, cash, goals, assets, cards, loans, settings } = useFinance()
  const [open, setOpen] = useState(false)

  return (
    <div className="space-y-4">
      <PageHeader title="Net worth" subtitle="Assets minus liabilities." action={<Button onClick={() => setOpen(true)}>Add asset</Button>} />
      <Card tone="hero">
        <p className="text-sm text-white/80">Net worth</p>
        <p className="mt-1 text-4xl font-semibold tabular">{formatMoney(worth.net, settings.currency)}</p>
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <p className="text-xs text-[var(--muted)]">Assets</p>
          <p className="text-xl font-semibold tabular">{formatMoney(worth.assets, settings.currency)}</p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--muted)]">Liabilities</p>
          <p className="text-xl font-semibold tabular">{formatMoney(worth.liabilities, settings.currency)}</p>
        </Card>
      </div>
      <Card>
        <h2 className="mb-3 font-semibold">Assets</h2>
        <Row label="Cash balance" value={formatMoney(cash, settings.currency)} />
        {goals.map((goal) => (
          <Row key={goal.id} label={goal.name} value={formatMoney(goal.currentAmount, settings.currency)} />
        ))}
        {assets.map((asset) => (
          <div key={asset.id} className="flex items-start justify-between gap-3 py-2 text-sm">
            <div className="min-w-0">
              <p className="truncate font-medium">{asset.name}</p>
              <p className="text-xs text-[var(--muted)]">{asset.type}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="tabular">{formatMoney(asset.value, settings.currency)}</p>
              <button className="text-xs text-[var(--danger)]" onClick={() => void softDelete('assets', asset.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">Liabilities</h2>
        {cards.map((card) => (
          <Row key={card.id} label={card.name} value={formatMoney(card.balance, settings.currency)} />
        ))}
        {loans.map((loan) => (
          <Row key={loan.id} label={loan.name} value={formatMoney(loan.remaining, settings.currency)} />
        ))}
      </Card>
      <Sheet open={open} title="Add asset" onClose={() => setOpen(false)}>
        <AssetForm onDone={() => setOpen(false)} />
      </Sheet>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-1 text-sm">
      <span>{label}</span>
      <span className="tabular">{value}</span>
    </div>
  )
}

function AssetForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('')
  const [type, setType] = useState(ASSET_TYPES[0])
  const [value, setValue] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault()
    await db.assets.add({ id: uid(), name, type, value: parseAmount(value) ?? 0, notes: '' })
    onDone()
  }
  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <Field label="Name"><Input value={name} onChange={(event) => setName(event.target.value)} /></Field>
      <Field label="Type">
        <Select value={type} onChange={(event) => setType(event.target.value)}>
          {ASSET_TYPES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </Select>
      </Field>
      <Field label="Value"><Input value={value} onChange={(event) => setValue(event.target.value)} /></Field>
      <Button className="w-full" type="submit">Save asset</Button>
    </form>
  )
}
