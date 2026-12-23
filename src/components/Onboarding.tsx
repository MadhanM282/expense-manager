import { Link } from 'react-router-dom'
import { db, ensureSettings } from '../db/database'
import { loadDemoData } from '../db/seed'
import { useCloud } from '../context/CloudContext'
import { Button, Card } from './ui'

export function Onboarding() {
  const { status } = useCloud()
  async function startFresh() {
    const settings = await ensureSettings()
    await db.settings.put({ ...settings, onboardingComplete: true, demoLoaded: false })
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-8 safe-top safe-bottom">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Khata</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Your money, clearly.</h1>
      <p className="mt-3 text-[var(--muted)]">
        Track salary, UPI spends, bills, cards, EMIs, and savings. The ledger stays on this device and can sync after you sign in.
      </p>
      <Card className="mt-6 space-y-3">
        <p className="text-sm text-[var(--muted)]">
          Start empty, or load sample data for Madhan so every screen has something to explore.
        </p>
        <Button className="w-full" onClick={() => void loadDemoData()}>
          Explore with demo data
        </Button>
        <Button className="w-full" variant="secondary" onClick={() => void startFresh()}>
          Start with a blank ledger
        </Button>
        {status.configured ? (
          <Link to="/login" className="block text-center text-sm font-medium text-[var(--accent)]">
            Sign in to sync an existing account
          </Link>
        ) : (
          <p className="text-center text-xs text-[var(--muted)]">Cloud sync is not configured.</p>
        )}
      </Card>
    </div>
  )
}
