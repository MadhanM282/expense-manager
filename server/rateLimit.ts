import { getMongo } from './mongo.js'

export async function hitRateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const { db } = await getMongo()
  const now = Date.now()
  const existing = await db.collection('authRateLimit').findOne({ key })
  if (!existing || existing.resetAt <= now) {
    await db.collection('authRateLimit').updateOne(
      { key },
      { $set: { key, count: 1, resetAt: now + windowMs, expiresAt: new Date(now + windowMs) } },
      { upsert: true },
    )
    return false
  }
  if (existing.count >= limit) return true
  await db.collection('authRateLimit').updateOne({ key }, { $inc: { count: 1 } })
  return false
}
