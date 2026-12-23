import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { Button, Card, Field, Input } from '../components/ui'
import { useCloud } from '../context/CloudContext'
import { signInEmail, startGoogleSignIn } from '../lib/cloud/api'

export function LoginPage() {
  const { status, afterAuth } = useCloud()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signInEmail({ email, password })
      const next = await afterAuth()
      navigate(next === 'merge' ? '/merge' : '/account')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  if (!status.configured) {
    return (
      <AuthLayout title="Cloud sync is not configured" subtitle="This copy of Khata is running in local-only mode.">
        <Card>
          <p className="text-sm text-[var(--muted)]">
            Add MongoDB and auth environment variables on the server to enable sign-in and device sync.
          </p>
        </Card>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Sign in" subtitle="Use the same account on your phone and laptop.">
      <Card>
        <form className="space-y-3" onSubmit={(event) => void submit(event)}>
          <Field label="Email">
            <Input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </Field>
          {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
          <Button className="w-full" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        {status.google ? (
          <Button className="mt-3 w-full" variant="secondary" onClick={() => void startGoogleSignIn()}>
            Continue with Google
          </Button>
        ) : null}
      </Card>
      <div className="mt-4 flex justify-between text-sm">
        <Link to="/signup" className="font-medium text-[var(--accent)]">
          Create account
        </Link>
        <Link to="/forgot-password" className="text-[var(--muted)]">
          Forgot password
        </Link>
      </div>
    </AuthLayout>
  )
}
