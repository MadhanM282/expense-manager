import { Link } from 'react-router-dom'
import { Button, Card, PageHeader } from '../components/ui'
import { useCloud } from '../context/CloudContext'

function formatWhen(value: string | null): string {
  if (!value) return 'Not synced yet'
  return new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
}

export function AccountPage() {
  const { status, user, sync, logout, removeAccount, syncNow } = useCloud()

  if (!status.configured) {
    return (
      <div className="space-y-4">
        <PageHeader title="Account" subtitle="Cloud sync is not configured." />
        <Card>
          <p className="text-sm text-[var(--muted)]">
            Cloud sync is not configured. Khata is storing this ledger only on this device.
          </p>
        </Card>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="space-y-4">
        <PageHeader title="Account" subtitle="Sign in to sync this ledger across devices." />
        <Card className="space-y-3">
          <p className="text-sm text-[var(--muted)]">The PIN lock stays optional and never leaves this device.</p>
          <Link to="/login">
            <Button className="w-full">Sign in</Button>
          </Link>
          <Link to="/signup">
            <Button className="w-full" variant="secondary">
              Create account
            </Button>
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Account" subtitle="Profile, sync status, and sign out." />
      <Card className="space-y-1">
        <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Signed in</p>
        <p className="text-lg font-semibold">{user.name}</p>
        <p className="text-sm text-[var(--muted)]">{user.email}</p>
      </Card>
      <Card className="space-y-2">
        <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Sync</p>
        <p className="font-semibold capitalize">{sync.status.replace('-', ' ')}</p>
        <p className="text-sm text-[var(--muted)]">Last synced: {formatWhen(sync.lastSyncedAt)}</p>
        {sync.lastError ? <p className="text-sm text-[var(--danger)]">{sync.lastError}</p> : null}
        <Button className="w-full" onClick={() => void syncNow()}>
          Sync now
        </Button>
      </Card>
      <Card className="space-y-3">
        <Button className="w-full" variant="secondary" onClick={() => void logout()}>
          Sign out
        </Button>
        <p className="text-xs text-[var(--muted)]">Signing out keeps the ledger on this device.</p>
        <Button
          className="w-full"
          variant="danger"
          onClick={() => {
            if (confirm('Delete this account and all cloud data? This device ledger will also be cleared.')) {
              void removeAccount()
            }
          }}
        >
          Delete account and all data
        </Button>
      </Card>
    </div>
  )
}
