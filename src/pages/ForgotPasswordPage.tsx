import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { Button, Card, Field, Input } from '../components/ui'
import { fetchLastDevEmail, requestPasswordReset } from '../lib/cloud/api'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [devLink, setDevLink] = useState('')
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    try {
      await requestPasswordReset(email)
      setMessage('If that email is registered, a reset link is on its way.')
      const mail = await fetchLastDevEmail()
      if (mail?.url) setDevLink(mail.url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start a reset.')
    }
  }

  return (
    <AuthLayout title="Forgot password" subtitle="We will email a reset link if the account exists.">
      <Card>
        <form className="space-y-3" onSubmit={(event) => void submit(event)}>
          <Field label="Email">
            <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </Field>
          {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
          {message ? <p className="text-sm text-[var(--ok)]">{message}</p> : null}
          {devLink ? (
            <p className="break-all text-xs text-[var(--muted)]">
              Local reset link: <a href={devLink}>{devLink}</a>
            </p>
          ) : null}
          <Button className="w-full" type="submit">
            Send reset link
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
