import { Link } from 'react-router-dom'
import { Card, PageHeader } from '../components/ui'

const links = [
  ['/income', 'Income'],
  ['/savings', 'Savings'],
  ['/budgets', 'Budgets'],
  ['/reports', 'Reports'],
  ['/analysis', 'Analysis'],
  ['/loans', 'Loans & EMIs'],
  ['/net-worth', 'Net worth'],
  ['/alerts', 'Alerts'],
  ['/settings', 'Settings'],
  ['/account', 'Account & sync'],
]

export function MorePage() {
  return (
    <div>
      <PageHeader title="More" subtitle="Everything else in the ledger." />
      <div className="space-y-2">
        {links.map(([to, label]) => (
          <Link key={to} to={to}>
            <Card className="font-medium">{label}</Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
