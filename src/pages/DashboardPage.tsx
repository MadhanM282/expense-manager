import { Link } from 'react-router-dom'
import { useFinance } from '../context/FinanceContext'
import { formatDisplayDate, greetingForHour } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { Card, PageHeader } from '../components/ui'

export function DashboardPage() {
  const finance = useFinance()
  const { settings, cash, monthIncomeTotal, monthExpenseTotal, bills, alerts, worth, today } = finance
  const upcoming = [...bills]
    .filter((bill) => bill.active)
    .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate))
    .slice(0, 4)
  const left = monthIncomeTotal - monthExpenseTotal

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${greetingForHour()}, ${settings.name}`}
        subtitle={formatDisplayDate(today)}
      />
      <Card tone="hero">
        <p className="text-sm text-white/80">Cash balance</p>
        <p className="mt-1 text-4xl font-semibold tabular">{formatMoney(cash, settings.currency)}</p>
        <p className="mt-2 text-sm text-white/80">Net worth {formatMoney(worth.net, settings.currency)}</p>
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Income</p>
          <p className="mt-1 text-xl font-semibold tabular">{formatMoney(monthIncomeTotal, settings.currency)}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Spend</p>
          <p className="mt-1 text-xl font-semibold tabular">{formatMoney(monthExpenseTotal, settings.currency)}</p>
        </Card>
      </div>
      <Card>
        <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Left this month</p>
        <p className="mt-1 text-2xl font-semibold tabular">{formatMoney(left, settings.currency)}</p>
      </Card>
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Upcoming bills</h2>
          <Link to="/bills" className="text-sm text-[var(--accent)]">
            See all
          </Link>
        </div>
        <div className="space-y-3">
          {upcoming.length === 0 ? <p className="text-sm text-[var(--muted)]">No bills yet.</p> : null}
          {upcoming.map((bill) => (
            <div key={bill.id} className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium">{bill.name}</p>
                <p className="text-xs text-[var(--muted)]">{formatDisplayDate(bill.nextDueDate)}</p>
              </div>
              <p className="font-semibold tabular">{formatMoney(bill.amount, settings.currency)}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Alerts</h2>
          <Link to="/alerts" className="text-sm text-[var(--accent)]">
            Open
          </Link>
        </div>
        <div className="space-y-3">
          {alerts.slice(0, 4).map((alert) => (
            <Link key={alert.id} to={alert.href} className="block">
              <p className="font-medium">{alert.title}</p>
              <p className="text-xs text-[var(--muted)]">{alert.body}</p>
            </Link>
          ))}
          {alerts.length === 0 ? <p className="text-sm text-[var(--muted)]">You are all caught up.</p> : null}
        </div>
      </Card>
    </div>
  )
}
