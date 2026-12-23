import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { Button, Card, Field, Input } from '../components/ui'
import { resetPassword } from '../lib/cloud/api'

function tokenFromLocation(): string {
  const hash = window.location.hash
  const query = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : window.location.search.slice(1)
  return new URLSearchParams(query).get('token') ?? ''
}

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const token = useMemo(() => tokenFromLocation(), [])
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await resetPassword(token, password)
      navigate('/login')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset the password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Reset password" subtitle="Choose a new password for this account.">
      <Card>
        <form className="space-y-3" onSubmit={(event) => void submit(event)}>
          <Field label="New password">
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </Field>
          {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
          <Button className="w-full" type="submit" disabled={busy || !token}>
            Save password
          </Button>
        </form>
      </Card>
      <p className="mt-4 text-center text-sm">
        <Link to="/login" className="font-medium text-[var(--accent)]">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
