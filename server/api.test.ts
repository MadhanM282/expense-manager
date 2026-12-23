import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { resetAuthCache } from './auth.js'
import { closeMongo } from './mongo.js'

let memory: MongoMemoryServer
let app: typeof import('./app.js').app

function cookieHeader(response: Response): string {
  const cookies = response.headers.getSetCookie?.() ?? []
  if (cookies.length) return cookies.map((item) => item.split(';')[0]).join('; ')
  const single = response.headers.get('set-cookie')
  return single ? single.split(';')[0] : ''
}

async function json(response: Response) {
  return response.json() as Promise<Record<string, unknown>>
}

beforeAll(async () => {
  memory = await MongoMemoryServer.create()
  process.env.MONGODB_URI = memory.getUri()
  process.env.MONGODB_DB = 'khata-test'
  process.env.MONGODB_TRANSACTIONS = 'false'
  process.env.BETTER_AUTH_SECRET = 'test-secret-test-secret-test-secret'
  process.env.BETTER_AUTH_URL = 'http://localhost:5173'
  process.env.AUTH_EXPOSE_DEV_LINKS = 'true'
  resetAuthCache()
  ;({ app } = await import('./app.js'))
})

afterAll(async () => {
  await closeMongo()
  await memory.stop()
})

async function signUp(email: string) {
  const response = await app.request('http://localhost:5173/api/auth/sign-up/email', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'http://localhost:5173' },
    body: JSON.stringify({ name: 'Madhan', email, password: 'password123' }),
  })
  expect(response.status).toBeLessThan(300)
  return cookieHeader(response)
}

describe('auth-scoped sync API', () => {
  it('reports cloud status when configured', async () => {
    const response = await app.request('http://localhost:5173/api/status')
    expect(response.status).toBe(200)
    expect(await json(response)).toMatchObject({ configured: true })
  })

  it('rejects sync without a session', async () => {
    const response = await app.request('http://localhost:5173/api/sync/pull')
    expect(response.status).toBe(401)
  })

  it('rejects an invalid push payload', async () => {
    const cookie = await signUp('invalid@example.com')
    const response = await app.request('http://localhost:5173/api/sync/push', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: 'http://localhost:5173' },
      body: JSON.stringify({ records: [{ collection: 'expenses' }] }),
    })
    expect(response.status).toBe(400)
  })

  it('keeps each user on their own ledger and applies last-write-wins', async () => {
    const cookieA = await signUp('a@example.com')
    const cookieB = await signUp('b@example.com')

    const pushA = await app.request('http://localhost:5173/api/sync/push', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: cookieA, origin: 'http://localhost:5173' },
      body: JSON.stringify({
        records: [
          {
            collection: 'expenses',
            recordId: 'shared-looking-id',
            data: { amount: 250, merchant: 'A shop' },
            updatedAt: '2026-03-01T10:00:00.000Z',
            deletedAt: null,
          },
        ],
      }),
    })
    expect(pushA.status).toBe(200)

    const pullB = await app.request('http://localhost:5173/api/sync/pull', {
      headers: { cookie: cookieB },
    })
    const bodyB = (await pullB.json()) as { records: { recordId: string }[] }
    expect(bodyB.records).toEqual([])

    const stale = await app.request('http://localhost:5173/api/sync/push', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: cookieA, origin: 'http://localhost:5173' },
      body: JSON.stringify({
        records: [
          {
            collection: 'expenses',
            recordId: 'shared-looking-id',
            data: { amount: 1, merchant: 'stale' },
            updatedAt: '2026-02-01T10:00:00.000Z',
            deletedAt: null,
          },
        ],
      }),
    })
    const staleBody = (await stale.json()) as { conflicts: { data: { merchant: string } }[] }
    expect(staleBody.conflicts[0]?.data.merchant).toBe('A shop')

    const pullA = await app.request('http://localhost:5173/api/sync/pull', {
      headers: { cookie: cookieA },
    })
    const bodyA = (await pullA.json()) as { records: { data: { merchant: string }; recordId: string }[]; cursor: string }
    expect(bodyA.records).toHaveLength(1)
    expect(bodyA.records[0]?.data.merchant).toBe('A shop')

    const since = await app.request(`http://localhost:5173/api/sync/pull?since=${encodeURIComponent(bodyA.cursor)}`, {
      headers: { cookie: cookieA },
    })
    const sinceBody = (await since.json()) as { records: unknown[] }
    expect(sinceBody.records).toEqual([])
  })

  it('deletes only the signed-in account data', async () => {
    const cookie = await signUp('delete-me@example.com')
    await app.request('http://localhost:5173/api/sync/push', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: 'http://localhost:5173' },
      body: JSON.stringify({
        records: [
          {
            collection: 'tags',
            recordId: 't1',
            data: { name: 'work' },
            updatedAt: '2026-03-02T10:00:00.000Z',
          },
        ],
      }),
    })
    const deleted = await app.request('http://localhost:5173/api/account', {
      method: 'DELETE',
      headers: { cookie, origin: 'http://localhost:5173' },
    })
    expect(deleted.status).toBe(200)
    const pull = await app.request('http://localhost:5173/api/sync/pull', { headers: { cookie } })
    expect(pull.status).toBe(401)
  })
})
