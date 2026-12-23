import { Link } from 'react-router-dom'
import { useCloud } from '../context/CloudContext'

export function CloudNotice() {
  const { status, user, sync } = useCloud()
  if (!status.configured) {
    return (
      <div className="mx-4 mb-2 rounded-2xl bg-[var(--bg-soft)] px-3 py-2 text-xs text-[var(--muted)]">
        Cloud sync is not configured. This ledger stays on this device.
      </div>
    )
  }
  if (!user) {
    return (
      <div className="mx-4 mb-2 rounded-2xl bg-[var(--accent-soft)] px-3 py-2 text-xs">
        <Link to="/login" className="font-medium text-[var(--accent)]">
          Sign in to sync across devices
        </Link>
      </div>
    )
  }
  if (sync.mergePending) {
    return (
      <div className="mx-4 mb-2 rounded-2xl bg-[var(--accent-soft)] px-3 py-2 text-xs">
        <Link to="/merge" className="font-medium text-[var(--accent)]">
          Finish first-login merge
        </Link>
      </div>
    )
  }
  return null
}
