import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { Button, Card, Field, Input } from '../components/ui'
import { useCloud } from '../context/CloudContext'
import { signUpEmail, startGoogleSignIn } from '../lib/cloud/api'

export function SignupPage() {
  const { status, afterAuth } = useCloud()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signUpEmail({ name, email, password })
      const next = await afterAuth()
      navigate(next === 'merge' ? '/merge' : '/account')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the account.')
    } finally {
      setBusy(false)
    }
  }

  if (!status.configured) {
    return (
      <AuthLayout title="Cloud sync is not configured" subtitle="Sign-up needs the cloud API and database.">
        <Card>
          <p className="text-sm text-[var(--muted)]">Khata still works locally on this device.</p>
        </Card>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Create account" subtitle="Your ledger stays on this device and syncs when you are online.">
      <Card>
        <form className="space-y-3" onSubmit={(event) => void submit(event)}>
          <Field label="Name">
            <Input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
          </Field>
          <Field label="Email">
            <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </Field>
          {status.email ? (
            <p className="text-xs text-[var(--muted)]">We will send a verification email before the first sign-in.</p>
          ) : null}
          {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
          <Button className="w-full" type="submit" disabled={busy}>
            {busy ? 'Creating…' : 'Create account'}
          </Button>
        </form>
        {status.google ? (
          <Button className="mt-3 w-full" variant="secondary" onClick={() => void startGoogleSignIn()}>
            Continue with Google
          </Button>
        ) : null}
      </Card>
      <p className="mt-4 text-center text-sm">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-[var(--accent)]">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
