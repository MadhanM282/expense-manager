import { useRef, useState } from 'react'
import { clearAllData, db, exportBackup, importBackup, softDelete, type BackupPayload } from '../db/database'
import { loadDemoData } from '../db/seed'
import type { ThemePreference } from '../db/types'
import { useFinance } from '../context/FinanceContext'
import { downloadText, expensesToCsv, incomesToCsv, parseExpenseCsv } from '../lib/csv'
import { CURRENCIES, parseAmount } from '../lib/money'
import { hashPin, isValidPin, randomSalt } from '../lib/pin'
import { requestNotificationPermission } from '../lib/notifications'
import { saveExpense } from '../db/repo'
import { uid } from '../lib/id'
import { Link } from 'react-router-dom'
import { Button, Card, Field, Input, PageHeader, Select } from '../components/ui'

export function SettingsPage() {
  const { settings, expenses, incomes, tags } = useFinance()
  const [name, setName] = useState(settings.name)
  const [opening, setOpening] = useState(String(settings.openingBalance))
  const [months, setMonths] = useState(String(settings.emergencyFundMonths))
  const [pin, setPin] = useState('')
  const [tagName, setTagName] = useState('')
  const backupRef = useRef<HTMLInputElement>(null)
  const csvRef = useRef<HTMLInputElement>(null)

  async function saveProfile() {
    await db.settings.update('app', {
      name,
      openingBalance: parseAmount(opening) ?? 0,
      emergencyFundMonths: Number(months) || 6,
    })
  }

  async function setPinLock() {
    if (!isValidPin(pin)) return
    const salt = randomSalt()
    const pinHash = await hashPin(pin, salt)
    await db.settings.update('app', { pinEnabled: true, pinSalt: salt, pinHash })
    setPin('')
  }

  async function exportJson() {
    const payload = await exportBackup()
    downloadText(`khata-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), 'application/json')
  }

  async function onBackupFile(file: File) {
    const payload = JSON.parse(await file.text()) as BackupPayload
    await importBackup(payload)
  }

  async function onCsvFile(file: File) {
    const rows = parseExpenseCsv(await file.text())
    for (const row of rows) {
      await saveExpense(row)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Settings" subtitle="Currency, theme, lock, backup, and demo data." />
      <Card className="space-y-2">
        <h2 className="font-semibold">Account and sync</h2>
        <p className="text-sm text-[var(--muted)]">Sign in to keep this ledger on your phone and laptop. PIN lock stays optional.</p>
        <Link to="/account">
          <Button className="w-full" variant="secondary">
            Open account
          </Button>
        </Link>
      </Card>
      <Card className="space-y-3">
        <Field label="Name">
          <Input value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="Currency">
          <Select
            value={settings.currency}
            onChange={(event) => void db.settings.update('app', { currency: event.target.value })}
          >
            {CURRENCIES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Theme">
          <Select
            value={settings.theme}
            onChange={(event) => void db.settings.update('app', { theme: event.target.value as ThemePreference })}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </Select>
        </Field>
        <Field label="Opening cash balance">
          <Input value={opening} onChange={(event) => setOpening(event.target.value)} />
        </Field>
        <Field label="Emergency fund months">
          <Input value={months} onChange={(event) => setMonths(event.target.value)} />
        </Field>
        <Button onClick={() => void saveProfile()}>Save profile</Button>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">App lock</h2>
        <p className="text-sm text-[var(--muted)]">Optional 4 to 6 digit PIN stored only on this device.</p>
        <Input value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="New PIN" />
        <div className="flex gap-2">
          <Button onClick={() => void setPinLock()}>Enable PIN</Button>
          <Button variant="secondary" onClick={() => void db.settings.update('app', { pinEnabled: false, pinHash: null, pinSalt: null })}>
            Disable PIN
          </Button>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Tags</h2>
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <button key={tag.id} className="rounded-full bg-[var(--bg-soft)] px-3 py-1 text-sm" onClick={() => void softDelete('tags', tag.id)}>
              {tag.name} ×
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input value={tagName} onChange={(event) => setTagName(event.target.value)} placeholder="New tag" />
          <Button
            onClick={() => {
              if (!tagName.trim()) return
              void db.tags.add({ id: uid(), name: tagName.trim(), color: '#0E7C66' })
              setTagName('')
            }}
          >
            Add
          </Button>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Notifications</h2>
        <Button
          variant="secondary"
          onClick={() =>
            void requestNotificationPermission().then((permission) =>
              db.settings.update('app', { notificationsEnabled: permission === 'granted' }),
            )
          }
        >
          {settings.notificationsEnabled ? 'Notifications enabled' : 'Enable PWA notifications'}
        </Button>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Backup and CSV</h2>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void exportJson()}>JSON backup</Button>
          <Button variant="secondary" onClick={() => backupRef.current?.click()}>
            Restore JSON
          </Button>
          <Button variant="secondary" onClick={() => downloadText('khata-expenses.csv', expensesToCsv(expenses))}>
            Export expenses CSV
          </Button>
          <Button variant="secondary" onClick={() => downloadText('khata-income.csv', incomesToCsv(incomes))}>
            Export income CSV
          </Button>
          <Button variant="secondary" onClick={() => csvRef.current?.click()}>
            Import expenses CSV
          </Button>
        </div>
        <input ref={backupRef} type="file" accept="application/json" hidden onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void onBackupFile(file)
        }} />
        <input ref={csvRef} type="file" accept=".csv,text/csv" hidden onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void onCsvFile(file)
        }} />
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Demo and reset</h2>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void loadDemoData()}>Load demo data</Button>
          <Button
            variant="danger"
            onClick={() => {
              if (confirm('Clear all local data?')) void clearAllData()
            }}
          >
            Clear data
          </Button>
        </div>
      </Card>
    </div>
  )
}
