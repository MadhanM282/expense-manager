import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Bell,
  ChartColumn,
  CreditCard,
  House,
  Menu,
  PiggyBank,
  Plus,
  Receipt,
  Settings,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { useFinance } from '../context/FinanceContext'
import { CloudNotice } from './CloudNotice'
import { ExpenseForm } from './ExpenseForm'
import { InstallPrompt } from './InstallPrompt'
import { Sheet } from './ui'

const primary = [
  { to: '/', label: 'Home', icon: House },
  { to: '/expenses', label: 'Spend', icon: Receipt },
  { to: '/bills', label: 'Bills', icon: Wallet },
  { to: '/cards', label: 'Cards', icon: CreditCard },
  { to: '/more', label: 'More', icon: Menu },
]

const desktop = [
  { to: '/', label: 'Dashboard', icon: House },
  { to: '/expenses', label: 'Expenses', icon: Receipt },
  { to: '/income', label: 'Income', icon: Wallet },
  { to: '/bills', label: 'Bills', icon: Wallet },
  { to: '/cards', label: 'Cards', icon: CreditCard },
  { to: '/savings', label: 'Savings', icon: PiggyBank },
  { to: '/budgets', label: 'Budgets', icon: ChartColumn },
  { to: '/reports', label: 'Reports', icon: ChartColumn },
  { to: '/analysis', label: 'Analysis', icon: ChartColumn },
  { to: '/loans', label: 'Loans', icon: Wallet },
  { to: '/net-worth', label: 'Net worth', icon: PiggyBank },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/account', label: 'Account', icon: Settings },
]

export function AppShell() {
  const { alerts, settings } = useFinance()
  const [quickAdd, setQuickAdd] = useState(false)
  const location = useLocation()

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)]">
      <aside className="no-print fixed inset-y-0 left-0 hidden w-64 border-r border-[var(--line)] bg-[var(--bg-elev)] p-4 lg:block">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Khata</p>
          <p className="mt-1 text-lg font-semibold">{settings.name}</p>
        </div>
        <nav className="space-y-1">
          {desktop.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-2xl px-3 text-sm font-medium ${
                  isActive ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--text)]'
                }`
              }
            >
              <item.icon size={18} />
              {item.label}
              {item.to === '/alerts' && alerts.length ? (
                <span className="ml-auto rounded-full bg-[var(--danger)] px-2 text-xs text-white">{alerts.length}</span>
              ) : null}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="lg:pl-64">
        <div className="safe-top no-print flex items-center justify-between px-4 py-3 lg:hidden">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Khata</p>
            <p className="text-sm text-[var(--muted)]">{settings.name}</p>
          </div>
          <NavLink to="/alerts" className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-elev)]">
            <Bell size={18} />
            {alerts.length ? (
              <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[var(--danger)]" />
            ) : null}
          </NavLink>
        </div>
        <InstallPrompt />
        <CloudNotice />
        <main className="mx-auto w-full max-w-5xl px-4 pb-40 pt-2 lg:pb-10">
          <Outlet />
        </main>
      </div>

      {location.pathname !== '/settings' ? (
        <button
          type="button"
          onClick={() => setQuickAdd(true)}
          className="no-print fixed bottom-[calc(5.4rem+env(safe-area-inset-bottom))] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-lg lg:bottom-8"
          aria-label="Add expense"
        >
          <Plus size={26} />
        </button>
      ) : null}

      <nav className="no-print safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-[var(--line)] bg-[var(--nav)] backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {primary.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  isActive ? 'text-[var(--accent)]' : 'text-[var(--muted)]'
                }`
              }
            >
              <item.icon size={20} />
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>

      <Sheet open={quickAdd} title="Quick add expense" onClose={() => setQuickAdd(false)}>
        <ExpenseForm onDone={() => setQuickAdd(false)} />
      </Sheet>
    </div>
  )
}
