import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { appUrl, cloudConfigured, exposeDevLinks, googleConfigured } from './env.js'
import { getAuth } from './auth.js'
import { ensureIndexes } from './indexes.js'
import { getMongo } from './mongo.js'
import { hitRateLimit } from './rateLimit.js'
import { pullQuerySchema, pushSchema } from './schemas.js'
import { deleteUserData, pullRecords, pushRecords } from './sync.js'

export const app = new Hono()

const allowedOrigins = new Set([
  appUrl(),
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
])

app.use(
  '/api/*',
  cors({
    origin: (origin) => (allowedOrigins.has(origin) ? origin : appUrl()),
    credentials: true,
  }),
)

app.get('/api/status', (c) =>
  c.json({
    configured: cloudConfigured(),
    google: googleConfigured(),
    email: Boolean(process.env.RESEND_API_KEY),
    reason: cloudConfigured() ? null : 'Cloud sync is not configured.',
  }),
)

app.all('/api/auth/*', async (c) => {
  if (!cloudConfigured()) {
    return c.json({ error: 'Cloud sync is not configured.' }, 503)
  }
  const ip = c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  if (c.req.method !== 'GET' && (await hitRateLimit(`auth:${ip}`, 40, 60_000))) {
    return c.json({ error: 'Too many auth attempts. Try again in a minute.' }, 429)
  }
  const { db } = await getMongo()
  await ensureIndexes(db)
  const auth = await getAuth()
  return auth.handler(c.req.raw)
})

async function requireUser(headers: Headers) {
  const auth = await getAuth()
  const session = await auth.api.getSession({ headers })
  return session?.user ?? null
}

app.get('/api/sync/pull', async (c) => {
  if (!cloudConfigured()) return c.json({ error: 'Cloud sync is not configured.' }, 503)
  const user = await requireUser(c.req.raw.headers)
  if (!user) return c.json({ error: 'Sign in required.' }, 401)
  const query = pullQuerySchema.safeParse({ since: c.req.query('since') })
  if (!query.success) return c.json({ error: 'Invalid cursor.' }, 400)
  const { db } = await getMongo()
  await ensureIndexes(db)
  return c.json(await pullRecords(db, user.id, query.data.since))
})

app.post('/api/sync/push', async (c) => {
  if (!cloudConfigured()) return c.json({ error: 'Cloud sync is not configured.' }, 503)
  const user = await requireUser(c.req.raw.headers)
  if (!user) return c.json({ error: 'Sign in required.' }, 401)
  const body = pushSchema.safeParse(await c.req.json())
  if (!body.success) return c.json({ error: 'Invalid sync payload.', details: body.error.flatten() }, 400)
  const { db } = await getMongo()
  await ensureIndexes(db)
  return c.json(await pushRecords(db, user.id, body.data.records))
})

app.get('/api/account', async (c) => {
  if (!cloudConfigured()) return c.json({ error: 'Cloud sync is not configured.' }, 503)
  const user = await requireUser(c.req.raw.headers)
  if (!user) return c.json({ error: 'Sign in required.' }, 401)
  return c.json({
    user: { id: user.id, name: user.name, email: user.email, emailVerified: user.emailVerified },
  })
})

app.delete('/api/account', async (c) => {
  if (!cloudConfigured()) return c.json({ error: 'Cloud sync is not configured.' }, 503)
  const user = await requireUser(c.req.raw.headers)
  if (!user) return c.json({ error: 'Sign in required.' }, 401)
  const { db } = await getMongo()
  await deleteUserData(db, user.id)
  return c.json({ ok: true })
})

app.get('/api/dev/last-email', async (c) => {
  if (!exposeDevLinks()) return c.json({ error: 'Not found' }, 404)
  const { db } = await getMongo()
  const mail = await db.collection('devMail').find({}).sort({ createdAt: -1 }).limit(1).next()
  return c.json(mail ?? null)
})
