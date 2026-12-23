import { useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { LockScreen } from './components/LockScreen'
import { Onboarding } from './components/Onboarding'
import { FinanceProvider, useFinance } from './context/FinanceContext'
import { AlertsPage } from './pages/AlertsPage'
import { AnalysisPage } from './pages/AnalysisPage'
import { BillsPage } from './pages/BillsPage'
import { BudgetsPage } from './pages/BudgetsPage'
import { CardsPage } from './pages/CardsPage'
import { DashboardPage } from './pages/DashboardPage'
import { ExpensesPage } from './pages/ExpensesPage'
import { IncomePage } from './pages/IncomePage'
import { LoansPage } from './pages/LoansPage'
import { MorePage } from './pages/MorePage'
import { NetWorthPage } from './pages/NetWorthPage'
import { ReportsPage } from './pages/ReportsPage'
import { SavingsPage } from './pages/SavingsPage'
import { SettingsPage } from './pages/SettingsPage'

function Gate() {
  const { ready, settings } = useFinance()
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem('khata-unlocked') === '1')

  if (!ready) {
    return <div className="flex min-h-dvh items-center justify-center text-[var(--muted)]">Opening Khata…</div>
  }
  if (!settings.onboardingComplete) return <Onboarding />
  if (settings.pinEnabled && !unlocked) {
    return (
      <LockScreen
        onUnlock={() => {
          sessionStorage.setItem('khata-unlocked', '1')
          setUnlocked(true)
        }}
      />
    )
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/expenses" element={<ExpensesPage />} />
        <Route path="/income" element={<IncomePage />} />
        <Route path="/bills" element={<BillsPage />} />
        <Route path="/cards" element={<CardsPage />} />
        <Route path="/savings" element={<SavingsPage />} />
        <Route path="/budgets" element={<BudgetsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/analysis" element={<AnalysisPage />} />
        <Route path="/loans" element={<LoansPage />} />
        <Route path="/net-worth" element={<NetWorthPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/more" element={<MorePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <FinanceProvider>
      <HashRouter>
        <Gate />
      </HashRouter>
    </FinanceProvider>
  )
}
