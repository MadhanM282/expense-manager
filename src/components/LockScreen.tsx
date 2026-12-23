import {  useState , type FormEvent } from 'react'
import { hashPin } from '../lib/pin'
import { useFinance } from '../context/FinanceContext'
import { Button, Input } from './ui'

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { settings } = useFinance()
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!settings.pinSalt || !settings.pinHash) {
      onUnlock()
      return
    }
    const hashed = await hashPin(pin, settings.pinSalt)
    if (hashed === settings.pinHash) {
      onUnlock()
      return
    }
    setError('That PIN does not match.')
    setPin('')
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 safe-top safe-bottom">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Khata locked</p>
      <h1 className="mt-3 text-3xl font-semibold">Enter PIN</h1>
      <form className="mt-6 space-y-3" onSubmit={(event) => void submit(event)}>
        <Input
          inputMode="numeric"
          autoFocus
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="••••"
        />
        {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
        <Button className="w-full" type="submit">
          Unlock
        </Button>
      </form>
    </div>
  )
}
