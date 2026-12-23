# Khata — Personal Finance PWA

Khata is an offline-first personal finance and expense manager. IndexedDB stays the working store on each device. Optional cloud login syncs the same account across a phone and a laptop. Default currency is INR with Indian grouping (`₹1,23,456`). Dates follow Asia/Kolkata.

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
- Optional PIN lock that stays on the device
- Demo data and empty-state onboarding
- Offline-first PWA with install prompt, maskable icons, and standalone display
- Optional email/password and Google sign-in with cross-device sync

## Run locally

Local-only mode needs no database:

```bash
npm install
npm run icons
npm run dev
```

If the API env vars are missing, Khata shows **Cloud sync is not configured** and keeps working from IndexedDB.

To exercise login and sync against an in-memory MongoDB:

```bash
npm run dev:cloud
```

Then open `http://localhost:5173`. Sign up with email and password. Google sign-in needs real OAuth credentials.

Use a production build to test the service worker:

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

## Cloud setup

Cloud sync uses MongoDB Atlas and a Node API in this same repo under `/api`. One Vercel project serves the PWA and the API.

The app builds and runs without these variables. In that case it stays local-only.

### Environment variables

Set these on Vercel, and in a local `.env` if you are not using `npm run dev:cloud`:

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes, for cloud | Atlas connection string |
| `MONGODB_DB` | No | Database name, default `khata` |
| `BETTER_AUTH_SECRET` | Yes, for cloud | Session secret, at least 32 random characters. `AUTH_SECRET` is accepted as an alias |
| `BETTER_AUTH_URL` | Yes, for cloud | Public app URL with no trailing slash, for example `https://your-app.vercel.app`. `APP_URL` is accepted as an alias |
| `GOOGLE_CLIENT_ID` | For Google sign-in | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | For Google sign-in | Google OAuth client secret |
| `RESEND_API_KEY` | No | Sends verification and reset emails. Without it, password reset links are logged on the server |
| `EMAIL_FROM` | No | From address used with Resend |
| `AUTH_EXPOSE_DEV_LINKS` | Local only | Set `true` only while testing reset links. Never enable this in production |

Copy `.env.example` when you want a local file.

### 1. Create a free MongoDB Atlas cluster

1. Go to [https://www.mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) and create a free account.
2. Create a free **M0** cluster. Any nearby region is fine.
3. Open **Database Access** and add a database user with a strong password. Give it read and write access to the `khata` database, or Atlas admin if you prefer a simpler first setup.
4. Open **Network Access** and add `0.0.0.0/0`. Vercel serverless functions do not have a fixed outbound IP, so Atlas must accept connections from any address. The database user password is still required. Do not share the connection string.
5. Click **Connect**, choose drivers, and copy the connection string. Replace `<password>` with the database user password. Example shape:

```text
mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/?retryWrites=true&w=majority
```

6. Optional: run `MONGODB_URI=... npm run setup:indexes` once. The API also creates indexes on startup, including `userId + updatedAt` and `userId + syncedAt + recordId`.

### 2. Create a Google OAuth client

Skip this if you only want email and password.

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or pick a project.
2. Configure the OAuth consent screen. External is fine for personal use. Add your email as a test user while the app is in testing.
3. Create an **OAuth client ID** of type **Web application**.
4. Add authorized JavaScript origins:
   - `http://localhost:5173`
   - `https://your-app.vercel.app`
5. Add authorized redirect URIs:
   - `http://localhost:5173/api/auth/callback/google`
   - `https://your-app.vercel.app/api/auth/callback/google`
6. Copy the client ID and client secret.

### 3. Set Vercel env vars and deploy

1. Import this GitHub repo into Vercel.
2. Framework preset: Vite. Build command: `npm run build`. Output directory: `dist`.
3. Add the environment variables above for Production and Preview. Set `BETTER_AUTH_URL` to the Vercel URL you will actually open.
4. Deploy. After the first deploy, if the URL changed, update `BETTER_AUTH_URL` and the Google redirect URI, then redeploy.
5. Open the site, create an account, and sign in on a second device with the same email.

`vercel.json` sends non-API routes to the PWA and leaves `/api` for the serverless functions.

## Sync model

IndexedDB is always the working store. Edits save locally first and enter an outbox. When the device is online and signed in, Khata pushes the outbox and pulls records newer than a server cursor.

Conflicts use **per-record last-write-wins** on `updatedAt`. Deletes are soft deletes (`deletedAt`), so a deletion can travel to the other device. The pull cursor is the server `syncedAt` time plus record id, which avoids missing writes when device clocks differ. If two devices edit the same record, the later timestamp wins. Equal timestamps keep the stored copy.

On first login from a device that already has local data, Khata asks whether to merge, upload this device, or replace the device with the cloud copy. The PIN is never uploaded.

## Install on a phone

1. Deploy the app over HTTPS, or open the production preview from a machine on the same network.
2. Open the site in Chrome on Android or Safari on iPhone.
3. Android Chrome: tap the install banner, or **Install app** / **Add to Home screen**.
4. iPhone Safari: tap Share, then **Add to Home Screen**.
5. Launch Khata from the home screen. It opens standalone and keeps working offline after the first load.

Notifications need permission from Alerts or Settings. iOS supports web notifications only after the app is added to the Home Screen.

## Deploy without cloud sync

The production build is a static `dist/` folder. Hash routing is used so the same build works on Vercel, Netlify, and GitHub Pages. Netlify and GitHub Pages can host the PWA, but cloud login needs the Vercel `/api` functions.

### Vercel

`vercel.json` is included. Import the repo and deploy. Build command: `npm run build`. Output: `dist`.

### Netlify

`netlify.toml` and `public/_redirects` are included. Build command: `npm run build`. Publish directory: `dist`.

### GitHub Pages

`.github/workflows/deploy-pages.yml` builds and publishes `dist`. In the repository settings, set Pages source to GitHub Actions. The Vite `base` is `./`, so project pages work without a custom base path.

## Data and privacy

Without cloud env vars, every record stays in the browser. With cloud sync, each query is scoped to the signed-in user. Passwords are hashed by Better Auth with scrypt. Sessions use httpOnly cookies. Auth routes are rate limited.

## Trade-offs

- Cash balance is derived from opening balance, income, non-credit expenses, card payments, and savings contributions. Credit-card spends increase card liability until you log a payment.
- Card payoff uses month-by-month simulation with APR/12, which is close to typical revolving-credit math and stays stable for the calculator.
- iOS install and notifications follow Safari’s Home Screen rules rather than the Chrome install prompt.
- PIN lock is a local convenience lock, not a substitute for device encryption.
- Last-write-wins is simple and works offline. Two people editing the same field at the same time will keep one version, not a field-level merge.
