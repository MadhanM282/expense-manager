export function authSecret(): string | undefined {
  return process.env.BETTER_AUTH_SECRET || process.env.AUTH_SECRET
}

export function appUrl(): string {
  return process.env.BETTER_AUTH_URL || process.env.APP_URL || 'http://localhost:5173'
}

export function mongoUri(): string | undefined {
  return process.env.MONGODB_URI
}

export function mongoDbName(): string {
  return process.env.MONGODB_DB || 'khata'
}

export function cloudConfigured(): boolean {
  return Boolean(mongoUri() && authSecret())
}

export function googleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
}

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY)
}

export function exposeDevLinks(): boolean {
  return process.env.AUTH_EXPOSE_DEV_LINKS === 'true'
}

export function mongoTransactionsEnabled(): boolean {
  if (process.env.MONGODB_TRANSACTIONS === 'true') return true
  if (process.env.MONGODB_TRANSACTIONS === 'false') return false
  const uri = mongoUri() ?? ''
  return uri.startsWith('mongodb+srv://') || uri.includes('replicaSet=')
}
