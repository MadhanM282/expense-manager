import { spawn } from 'node:child_process'
import { MongoMemoryServer } from 'mongodb-memory-server'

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

  const api = spawn('npx', ['tsx', 'scripts/dev-api.ts'], {
    stdio: 'inherit',
    env: process.env,
  })
  const web = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', '5173'], {
    stdio: 'inherit',
    env: process.env,
  })

  const stop = () => {
    api.kill('SIGTERM')
    web.kill('SIGTERM')
    process.exit(0)
  }
  process.on('SIGINT', stop)
  process.on('SIGTERM', stop)
}

void main()
