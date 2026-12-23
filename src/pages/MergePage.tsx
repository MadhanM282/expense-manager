import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { Button, Card } from '../components/ui'
import { useCloud } from '../context/CloudContext'
import { resolveMerge, startSyncLoop } from '../lib/sync/engine'

export function MergePage() {
  const { user } = useCloud()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function choose(choice: 'merge' | 'upload' | 'cloud') {
    if (!user) return
    setBusy(true)
    setError('')
    try {
      await resolveMerge(choice, user.id)
      startSyncLoop(user.id)
      navigate('/account')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not finish the first sync.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Bring this device’s ledger?"
      subtitle="This device already has local data. Choose how to combine it with the account."
    >
      <div className="space-y-3">
        <Card className="space-y-2">
          <h2 className="font-semibold">Merge</h2>
          <p className="text-sm text-[var(--muted)]">
            Keep both copies. For the same record, the newer updated time wins.
          </p>
          <Button className="w-full" disabled={busy} onClick={() => void choose('merge')}>
            Merge local and cloud
          </Button>
        </Card>
        <Card className="space-y-2">
          <h2 className="font-semibold">Upload this device</h2>
          <p className="text-sm text-[var(--muted)]">Treat this device as the source of truth and overwrite older cloud copies.</p>
          <Button className="w-full" variant="secondary" disabled={busy} onClick={() => void choose('upload')}>
            Upload local data
          </Button>
        </Card>
        <Card className="space-y-2">
          <h2 className="font-semibold">Use cloud data</h2>
          <p className="text-sm text-[var(--muted)]">Replace this device’s ledger with the account copy. The PIN stays local.</p>
          <Button className="w-full" variant="secondary" disabled={busy} onClick={() => void choose('cloud')}>
            Use cloud data
          </Button>
        </Card>
        {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
      </div>
    </AuthLayout>
  )
}
