# Khata — Personal Finance PWA

Khata is a local-first personal finance and expense manager. It runs entirely in the browser, stores data in IndexedDB, and installs as a Progressive Web App. Default currency is INR with Indian grouping (`₹1,23,456`). Dates follow Asia/Kolkata.

The sample profile is Madhan, an Indian frontend developer. Load demo data from onboarding or Settings to explore every screen.

## Features

- Income: salary, cash received, freelance, refunds, gifts, sources, categories, and recurring income
- Daily expenses: one-handed quick add, category, payment method (cash, UPI, debit, credit), notes, date, tags, edit, delete, search, and filters
- Bills and subscriptions: monthly, quarterly, and yearly frequency, due dates, mark as paid (logs an expense), reminders
- Credit cards: multiple cards, limit, balance, statement date, due date, minimum due, APR, payments, utilization
- Payoff calculator plus avalanche and snowball comparison
- Emergency fund target and savings goals with contributions and progress
- Monthly reports: income vs expense, net savings, savings rate, category breakdown, month-over-month comparison, charts, CSV export, print/PDF
- Alerts center and optional PWA notifications for bills, card dues, budget overspend, high utilization, and a low emergency fund
- Spending analysis: category trends, top merchants and categories, daily average, weekday spend, unusual spikes
- Monthly category budgets with progress and warnings
- Dashboard with cash balance, this month’s income and spend, upcoming bills, and alerts
- Loans and EMIs, net worth (assets minus liabilities), tags
- Light and dark themes, switchable currency
- JSON backup/restore, CSV import/export
- Optional PIN lock
- Demo data and empty-state onboarding
- Offline-first PWA with install prompt, maskable icons, and standalone display

## Run locally

```bash
npm install
npm run icons
npm run dev
```

Then open the URL Vite prints. Use a production build to test the service worker:

```bash
npm run build
npm run preview
```

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Install on a phone

1. Deploy the app over HTTPS, or open the production preview from a machine on the same network.
2. Open the site in Chrome on Android or Safari on iPhone.
3. Android Chrome: tap the install banner, or **Install app** / **Add to Home screen**.
4. iPhone Safari: tap Share, then **Add to Home Screen**.
5. Launch Khata from the home screen. It opens standalone and keeps working offline after the first load.

Notifications need permission from Alerts or Settings. iOS supports web notifications only after the app is added to the Home Screen.

## Deploy

The production build is a static `dist/` folder. Hash routing is used so the same build works on Vercel, Netlify, and GitHub Pages.

### Vercel

`vercel.json` is included. Import the repo and deploy. Build command: `npm run build`. Output: `dist`.

### Netlify

`netlify.toml` and `public/_redirects` are included. Build command: `npm run build`. Publish directory: `dist`.

### GitHub Pages

`.github/workflows/deploy-pages.yml` builds and publishes `dist`. In the repository settings, set Pages source to GitHub Actions. The Vite `base` is `./`, so project pages work without a custom base path.

## Data and privacy

All records stay in the browser (IndexedDB via Dexie). There is no backend. Use JSON backup before clearing site data or switching devices.

## Trade-offs

- Cash balance is derived from opening balance, income, non-credit expenses, card payments, and savings contributions. Credit-card spends increase card liability until you log a payment.
- Card payoff uses month-by-month simulation with APR/12, which is close to typical revolving-credit math and stays stable for the calculator.
- iOS install and notifications follow Safari’s Home Screen rules rather than the Chrome install prompt.
- PIN lock is a local convenience lock, not a substitute for device encryption.
