import { serve } from '@hono/node-server'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { app } from '../server/app.js'
import { closeMongo } from '../server/mongo.js'
import { resetAuthCache } from '../server/auth.js'

async function main() {
  if (!process.env.MONGODB_URI) {
    const memory = await MongoMemoryServer.create()
    process.env.MONGODB_URI = memory.getUri()
    process.env.MONGODB_TRANSACTIONS = 'false'
    console.log(`In-memory MongoDB at ${process.env.MONGODB_URI}`)
  }
  process.env.BETTER_AUTH_SECRET ||= process.env.AUTH_SECRET || 'dev-only-khata-secret-change-me-32b'
  process.env.BETTER_AUTH_URL ||= process.env.APP_URL || 'http://localhost:5173'
  process.env.AUTH_EXPOSE_DEV_LINKS ||= 'true'
  resetAuthCache()

  const port = Number(process.env.API_PORT || 8787)
  serve({ fetch: app.fetch, port }, () => {
    console.log(`Khata API listening on http://127.0.0.1:${port}`)
  })

  const shutdown = async () => {
    await closeMongo()
    process.exit(0)
  }
  process.on('SIGINT', () => void shutdown())
  process.on('SIGTERM', () => void shutdown())
}

void main()
