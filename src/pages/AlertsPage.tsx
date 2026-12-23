import { Link } from 'react-router-dom'
import { dismissAlert } from '../db/repo'
import { useFinance } from '../context/FinanceContext'
import { requestNotificationPermission } from '../lib/notifications'
import { db } from '../db/database'
import { Button, Card, EmptyState, PageHeader } from '../components/ui'

export function AlertsPage() {
  const { alerts, settings } = useFinance()

  async function enableNotifications() {
    const permission = await requestNotificationPermission()
    await db.settings.update('app', { notificationsEnabled: permission === 'granted' })
  }

  return (
    <div>
      <PageHeader
        title="Alerts"
        subtitle="Bills, cards, budgets, and the emergency fund."
        action={
          <Button variant="secondary" onClick={() => void enableNotifications()}>
            {settings.notificationsEnabled ? 'On' : 'Enable'}
          </Button>
        }
      />
      {alerts.length === 0 ? (
        <EmptyState title="No open alerts" body="Upcoming dues and budget warnings will land here." />
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <Card key={alert.id}>
              <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{alert.severity}</p>
              <p className="mt-1 font-semibold">{alert.title}</p>
              <p className="text-sm text-[var(--muted)]">{alert.body}</p>
              <div className="mt-3 flex gap-2">
                <Link to={alert.href} className="inline-flex min-h-11 items-center rounded-2xl bg-[var(--accent)] px-4 text-sm font-semibold text-white">
                  Open
                </Link>
                <Button variant="ghost" onClick={() => void dismissAlert(alert.id)}>
                  Dismiss
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
