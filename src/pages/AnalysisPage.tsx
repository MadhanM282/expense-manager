import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useFinance } from '../context/FinanceContext'
import { categoryTrends, dailyAverage, spendingByWeekday, topBy, unusualSpikes } from '../lib/analysis'
import { formatDisplayDate, parseISODate } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { Card, PageHeader } from '../components/ui'

export function AnalysisPage() {
  const { expenses, month, settings, today } = useFinance()
  const monthExpenses = expenses.filter((expense) => expense.date.startsWith(month))
  const daysElapsed = parseISODate(today).day
  const merchants = topBy(monthExpenses, 'merchant')
  const categories = topBy(monthExpenses, 'category')
  const weekday = spendingByWeekday(monthExpenses)
  const spikes = unusualSpikes(monthExpenses)
  const trends = categoryTrends(expenses, month).map((row) => ({
    month: row.month.slice(5),
    total: Object.values(row.totals).reduce((sum, value) => sum + value, 0),
  }))

  return (
    <div className="space-y-4">
      <PageHeader title="Spending analysis" subtitle="Trends, merchants, weekdays, and spikes." />
      <Card>
        <p className="text-xs text-[var(--muted)]">Daily average this month</p>
        <p className="text-2xl font-semibold tabular">{formatMoney(dailyAverage(monthExpenses, daysElapsed), settings.currency)}</p>
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">Six-month trend</h2>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="total" stroke="#0E7C66" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">Spending by weekday</h2>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekday}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="amount" fill="#C9842A" radius={8} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">Top categories</h2>
        {categories.map((row) => (
          <div key={row.name} className="flex justify-between py-1 text-sm">
            <span>{row.name}</span>
            <span className="tabular">{formatMoney(row.amount, settings.currency)}</span>
          </div>
        ))}
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">Top merchants</h2>
        {merchants.map((row) => (
          <div key={row.name} className="flex justify-between py-1 text-sm">
            <span>{row.name}</span>
            <span className="tabular">{formatMoney(row.amount, settings.currency)}</span>
          </div>
        ))}
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">Unusual spikes</h2>
        {spikes.length === 0 ? <p className="text-sm text-[var(--muted)]">No spike days this month.</p> : null}
        {spikes.map((spike) => (
          <div key={spike.date} className="flex justify-between py-1 text-sm">
            <span>{formatDisplayDate(spike.date)}</span>
            <span className="tabular">{formatMoney(spike.amount, settings.currency)}</span>
          </div>
        ))}
      </Card>
    </div>
  )
}
