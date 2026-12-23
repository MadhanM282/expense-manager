import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-8 safe-top safe-bottom">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Khata</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">{subtitle}</p>
      <div className="mt-6">{children}</div>
      <p className="mt-6 text-center text-sm text-[var(--muted)]">
        <Link to="/" className="font-medium text-[var(--accent)]">
          Continue without an account
        </Link>
      </p>
    </div>
  )
}
