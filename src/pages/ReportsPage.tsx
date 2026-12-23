import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useFinance } from '../context/FinanceContext'
import { formatMonthLabel, shiftMonth } from '../lib/dates'
import { downloadText, toCsv } from '../lib/csv'
import { formatMoney } from '../lib/money'
import { compareMonths } from '../lib/reports'
import { Button, Card, PageHeader } from '../components/ui'

const COLORS = ['#0E7C66', '#C9842A', '#3B6EA5', '#C2413A', '#6B5B95', '#1F8A4C', '#8A4B2F']

export function ReportsPage() {
  const { incomes, expenses, month, settings } = useFinance()
  const [selected, setSelected] = useState(month)
  const comparison = useMemo(() => compareMonths(incomes, expenses, selected), [incomes, expenses, selected])
  const { current, previous } = comparison

  function exportCsv() {
    downloadText(
      `khata-report-${selected}.csv`,
      toCsv([
        { metric: 'Income', value: current.income },
        { metric: 'Expense', value: current.expense },
        { metric: 'Net savings', value: current.net },
        { metric: 'Savings rate', value: current.savingsRate },
        ...current.categories.map((row) => ({ metric: row.category, value: row.amount })),
      ]),
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports"
        subtitle={formatMonthLabel(selected)}
        action={
          <div className="flex gap-2 no-print">
            <Button variant="secondary" onClick={() => setSelected(shiftMonth(selected, -1))}>
              Prev
            </Button>
            <Button variant="secondary" onClick={() => setSelected(shiftMonth(selected, 1))}>
              Next
            </Button>
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <p className="text-xs text-[var(--muted)]">Income</p>
          <p className="text-xl font-semibold tabular">{formatMoney(current.income, settings.currency)}</p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--muted)]">Expense</p>
          <p className="text-xl font-semibold tabular">{formatMoney(current.expense, settings.currency)}</p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--muted)]">Net savings</p>
          <p className="text-xl font-semibold tabular">{formatMoney(current.net, settings.currency)}</p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--muted)]">Savings rate</p>
          <p className="text-xl font-semibold tabular">{current.savingsRate}%</p>
        </Card>
      </div>
      <Card>
        <h2 className="mb-3 font-semibold">Income vs expense</h2>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={[{ name: formatMonthLabel(selected), income: current.income, expense: current.expense }]}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="income" fill="#0E7C66" radius={8} />
              <Bar dataKey="expense" fill="#C9842A" radius={8} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">Category breakdown</h2>
        <CategoryDonut slices={current.categories} />
        <div className="mt-2 space-y-1">
          {current.categories.map((row) => (
            <div key={row.category} className="flex justify-between text-sm">
              <span>{row.category}</span>
              <span className="tabular">
                {formatMoney(row.amount, settings.currency)} · {row.share}%
              </span>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <h2 className="font-semibold">Month over month</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">Compared with {formatMonthLabel(previous.month)}</p>
        <div className="mt-3 space-y-1 text-sm">
          <p>Income change: {formatMoney(comparison.incomeDelta, settings.currency)}</p>
          <p>Expense change: {formatMoney(comparison.expenseDelta, settings.currency)}</p>
          <p>Net change: {formatMoney(comparison.netDelta, settings.currency)}</p>
        </div>
      </Card>
      <div className="no-print flex flex-wrap gap-2">
        <Button onClick={exportCsv}>Export CSV</Button>
        <Button variant="secondary" onClick={() => window.print()}>
          Print / PDF
        </Button>
      </div>
    </div>
  )
}

function CategoryDonut({ slices }: { slices: { category: string; amount: number }[] }) {
  const total = slices.reduce((sum, slice) => sum + slice.amount, 0)
  if (total <= 0) {
    return <p className="text-sm text-[var(--muted)]">No spending in this month.</p>
  }
  const radius = 54
  const cx = 70
  const cy = 70
  const arcs = slices.reduce<{ category: string; start: number; end: number }[]>((acc, slice) => {
    const start = acc.length === 0 ? -90 : acc[acc.length - 1].end
    const end = start + (slice.amount / total) * 360
    acc.push({ category: slice.category, start, end })
    return acc
  }, [])
  return (
    <svg viewBox="0 0 140 140" className="mx-auto h-40 w-40" role="img" aria-label="Category breakdown">
      {arcs.map((arc, index) => (
        <path key={arc.category} d={donutSlice(cx, cy, radius, arc.start, arc.end)} fill={COLORS[index % COLORS.length]} />
      ))}
      <circle cx={cx} cy={cy} r="32" fill="var(--bg-elev)" />
    </svg>
  )
}

function donutSlice(cx: number, cy: number, radius: number, startAngle: number, endAngle: number): string {
  const start = polar(cx, cy, radius, endAngle)
  const end = polar(cx, cy, radius, startAngle)
  const large = endAngle - startAngle > 180 ? 1 : 0
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${large} 0 ${end.x} ${end.y} Z`
}

function polar(cx: number, cy: number, radius: number, angle: number) {
  const rad = (angle * Math.PI) / 180
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) }
}
