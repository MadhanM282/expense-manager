import type { AppAlert } from '../db/types'

const SENT_KEY = 'khata-notified-alerts'

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) return 'denied'
  if (Notification.permission === 'granted') return 'granted'
  return Notification.requestPermission()
}

export async function notifyAlerts(alerts: AppAlert[]): Promise<void> {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  const sent = new Set<string>(JSON.parse(localStorage.getItem(SENT_KEY) ?? '[]') as string[])
  const pending = alerts.filter((alert) => alert.severity !== 'info' && !sent.has(alert.id)).slice(0, 3)
  if (pending.length === 0) return

  const registration = await navigator.serviceWorker?.getRegistration()
  for (const alert of pending) {
    if (registration) {
      await registration.showNotification(alert.title, {
        body: alert.body,
        icon: './pwa-192.png',
        badge: './pwa-192.png',
        tag: alert.id,
      })
    } else {
      new Notification(alert.title, { body: alert.body, icon: './pwa-192.png', tag: alert.id })
    }
    sent.add(alert.id)
  }
  localStorage.setItem(SENT_KEY, JSON.stringify([...sent].slice(-80)))
}
