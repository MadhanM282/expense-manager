import {  useState , type FormEvent } from 'react'
import { db, softDelete } from '../db/database'
import { payLoan } from '../db/repo'
import type { Loan } from '../db/types'
import { useFinance } from '../context/FinanceContext'
import { formatDisplayDate } from '../lib/dates'
import { uid } from '../lib/id'
import { formatMoney, parseAmount } from '../lib/money'
import { Button, Card, EmptyState, Field, Input, PageHeader, ProgressBar, Sheet } from '../components/ui'

export function LoansPage() {
  const { loans, settings, today } = useFinance()
  const [open, setOpen] = useState(false)

  return (
    <div>
      <PageHeader title="Loans & EMIs" subtitle="Track remaining principal and monthly EMIs." action={<Button onClick={() => setOpen(true)}>Add</Button>} />
      {loans.length === 0 ? (
        <EmptyState title="No loans yet" body="Add a bike, home, or personal loan to track EMIs." />
      ) : (
        <div className="space-y-3">
          {loans.map((loan) => {
            const paid = loan.principal > 0 ? ((loan.principal - loan.remaining) / loan.principal) * 100 : 0
            return (
              <Card key={loan.id}>
                <p className="font-semibold">{loan.name}</p>
                <p className="text-xs text-[var(--muted)]">
                  {loan.lender} · EMI {formatMoney(loan.emi, settings.currency)} · next {formatDisplayDate(loan.nextDueDate)}
                </p>
                <p className="mt-2 text-sm">
                  Remaining {formatMoney(loan.remaining, settings.currency)} of {formatMoney(loan.principal, settings.currency)}
                </p>
                <div className="mt-2">
                  <ProgressBar value={paid} />
                </div>
                <div className="mt-3 flex gap-2">
                  <Button onClick={() => void payLoan(loan, today)}>Pay EMI</Button>
                  <Button variant="ghost" onClick={() => void softDelete('loans', loan.id)}>
                    Delete
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      <Sheet open={open} title="Add loan" onClose={() => setOpen(false)}>
        <LoanForm onDone={() => setOpen(false)} />
      </Sheet>
    </div>
  )
}

function LoanForm({ onDone }: { onDone: () => void }) {
  const { today } = useFinance()
  const [name, setName] = useState('')
  const [lender, setLender] = useState('')
  const [principal, setPrincipal] = useState('')
  const [emi, setEmi] = useState('')
  const [interestRate, setInterestRate] = useState('11')
  const [tenureMonths, setTenureMonths] = useState('24')
  async function submit(event: FormEvent) {
    event.preventDefault()
    const amount = parseAmount(principal) ?? 0
    const loan: Loan = {
      id: uid(),
      name,
      lender,
      principal: amount,
      remaining: amount,
      emi: parseAmount(emi) ?? 0,
      interestRate: parseAmount(interestRate) ?? 0,
      tenureMonths: Number(tenureMonths),
      startDate: today,
      nextDueDate: today,
      notes: '',
    }
    await db.loans.add(loan)
    onDone()
  }
  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <Field label="Name"><Input value={name} onChange={(event) => setName(event.target.value)} /></Field>
      <Field label="Lender"><Input value={lender} onChange={(event) => setLender(event.target.value)} /></Field>
      <Field label="Principal"><Input value={principal} onChange={(event) => setPrincipal(event.target.value)} /></Field>
      <Field label="EMI"><Input value={emi} onChange={(event) => setEmi(event.target.value)} /></Field>
      <Field label="Interest %"><Input value={interestRate} onChange={(event) => setInterestRate(event.target.value)} /></Field>
      <Field label="Tenure months"><Input value={tenureMonths} onChange={(event) => setTenureMonths(event.target.value)} /></Field>
      <Button className="w-full" type="submit">Save loan</Button>
    </form>
  )
}
