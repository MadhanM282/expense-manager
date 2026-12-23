import type { Db } from 'mongodb'

export async function ensureIndexes(db: Db): Promise<void> {
  const ledger = db.collection('ledger')
  await ledger.createIndex({ userId: 1, collection: 1, recordId: 1 }, { unique: true, name: 'ledger_user_record_uidx' })
  await ledger.createIndex({ userId: 1, syncedAt: 1, recordId: 1 }, { name: 'ledger_user_synced_idx' })
  await ledger.createIndex({ userId: 1, updatedAt: 1 }, { name: 'ledger_user_updated_idx' })
  await db.collection('authRateLimit').createIndex({ key: 1 }, { unique: true, name: 'auth_rate_key_uidx' })
  await db.collection('authRateLimit').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'auth_rate_ttl' })
  await db.collection('devMail').createIndex({ createdAt: 1 }, { expireAfterSeconds: 3600, name: 'dev_mail_ttl' })
}
