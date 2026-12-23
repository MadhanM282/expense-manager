import { useEffect, useState } from 'react'
import { Button } from './ui'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallPrompt() {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [hidden, setHidden] = useState(() => localStorage.getItem('khata-install-dismissed') === '1')

  useEffect(() => {
    const handler = (raw: Event) => {
      raw.preventDefault()
      setEvent(raw as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  if (!event || hidden) return null

  return (
    <div className="no-print mx-4 mb-3 rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-3">
      <p className="text-sm font-semibold">Install Khata on this phone</p>
      <p className="mt-1 text-xs text-[var(--muted)]">Add it to the home screen for offline use and a full-screen app.</p>
      <div className="mt-3 flex gap-2">
        <Button
          onClick={() => {
            void event.prompt()
            setEvent(null)
          }}
        >
          Install
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            localStorage.setItem('khata-install-dismissed', '1')
            setHidden(true)
          }}
        >
          Not now
        </Button>
      </div>
    </div>
  )
}
