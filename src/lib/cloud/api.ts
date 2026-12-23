export interface CloudStatus {
  configured: boolean
  google: boolean
  email: boolean
  reason: string | null
}

export interface SessionUser {
  id: string
  name: string
  email: string
  emailVerified?: boolean
}

async function parseJson(response: Response): Promise<Record<string, unknown>> {
  try {
    return (await response.json()) as Record<string, unknown>
  } catch {
    return {}
  }
}

export async function fetchCloudStatus(): Promise<CloudStatus> {
  try {
    const response = await fetch('/api/status', { credentials: 'include' })
    if (!response.ok) {
      return { configured: false, google: false, email: false, reason: 'Cloud sync is not configured.' }
    }
    const body = (await response.json()) as CloudStatus
    return {
      configured: Boolean(body.configured),
      google: Boolean(body.google),
      email: Boolean(body.email),
      reason: body.configured ? null : body.reason || 'Cloud sync is not configured.',
    }
  } catch {
    return { configured: false, google: false, email: false, reason: 'Cloud sync is not configured.' }
  }
}

export async function authRequest(path: string, body?: Record<string, unknown>): Promise<Record<string, unknown>> {
  const response = await fetch(`/api/auth${path}`, {
    method: body ? 'POST' : 'GET',
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await parseJson(response)
  if (!response.ok) {
    const message =
      (typeof data.message === 'string' && data.message) ||
      (typeof data.error === 'string' && data.error) ||
      'Request failed.'
    throw new Error(message)
  }
  return data
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const response = await fetch('/api/auth/get-session', { credentials: 'include' })
    if (!response.ok) return null
    const data = (await response.json()) as { user?: SessionUser } | null
    return data?.user ?? null
  } catch {
    return null
  }
}

export async function signUpEmail(input: { name: string; email: string; password: string }): Promise<void> {
  await authRequest('/sign-up/email', input)
}

export async function signInEmail(input: { email: string; password: string }): Promise<void> {
  await authRequest('/sign-in/email', input)
}

export async function signOut(): Promise<void> {
  await authRequest('/sign-out', {})
}

export async function requestPasswordReset(email: string): Promise<void> {
  const redirectTo = `${window.location.origin}/#/reset-password`
  await authRequest('/request-password-reset', { email, redirectTo })
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  await authRequest('/reset-password', { token, newPassword })
}

export async function startGoogleSignIn(): Promise<void> {
  const data = await authRequest('/sign-in/social', {
    provider: 'google',
    callbackURL: `${window.location.origin}/#/account`,
  })
  if (typeof data.url === 'string') {
    window.location.href = data.url
    return
  }
  throw new Error('Google sign-in is not available.')
}

export async function fetchLastDevEmail(): Promise<{ url?: string; subject?: string } | null> {
  try {
    const response = await fetch('/api/dev/last-email', { credentials: 'include' })
    if (!response.ok) return null
    return (await response.json()) as { url?: string; subject?: string }
  } catch {
    return null
  }
}

export async function deleteAccount(): Promise<void> {
  const response = await fetch('/api/account', { method: 'DELETE', credentials: 'include' })
  if (!response.ok) {
    const data = await parseJson(response)
    throw new Error(typeof data.error === 'string' ? data.error : 'Could not delete the account.')
  }
}
