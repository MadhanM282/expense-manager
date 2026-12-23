import { db, ensureSettings } from '../db/database'
import { loadDemoData } from '../db/seed'
import { Button, Card } from './ui'

export function Onboarding() {
  async function startFresh() {
    const settings = await ensureSettings()
    await db.settings.put({ ...settings, onboardingComplete: true, demoLoaded: false })
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-8 safe-top safe-bottom">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Khata</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Your money, clearly.</h1>
      <p className="mt-3 text-[var(--muted)]">
        Track salary, UPI spends, bills, cards, EMIs, and savings on this device. Nothing leaves the browser.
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
      </Card>
    </div>
  )
}
