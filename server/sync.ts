import { ObjectId, type Db } from 'mongodb'
import { isSyncCollection } from './collections.js'
import { mergeRecord, stripPrivateSettings, type StoredSyncRecord, type SyncRecordInput } from './syncLogic.js'

function parseCursor(since?: string): { syncedAt?: Date; recordId?: string } {
  if (!since) return {}
  const [iso, recordId] = since.split('|')
  const syncedAt = new Date(iso)
  if (Number.isNaN(syncedAt.getTime())) return {}
  return { syncedAt, recordId }
}

export async function pullRecords(db: Db, userId: string, since?: string) {
  const cursor = parseCursor(since)
  const filter: Record<string, unknown> = { userId }
  if (cursor.syncedAt) {
    filter.$or = [
      { syncedAt: { $gt: cursor.syncedAt } },
      ...(cursor.recordId ? [{ syncedAt: cursor.syncedAt, recordId: { $gt: cursor.recordId } }] : []),
    ]
  }
  const rows = await db
    .collection<StoredSyncRecord>('ledger')
    .find(filter)
    .sort({ syncedAt: 1, recordId: 1 })
    .limit(1000)
    .toArray()

  const last = rows.at(-1)
  return {
    records: rows.map((row) => ({
      collection: row.collection,
      recordId: row.recordId,
      data: row.data,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt ?? null,
    })),
    cursor: last ? `${last.syncedAt.toISOString()}|${last.recordId}` : since ?? '',
    serverTime: new Date().toISOString(),
  }
}

export async function pushRecords(db: Db, userId: string, records: SyncRecordInput[]) {
  const accepted: string[] = []
  const rejected: StoredSyncRecord[] = []
  const ledger = db.collection<StoredSyncRecord>('ledger')

  for (const incoming of records) {
    if (!isSyncCollection(incoming.collection)) continue
    const data = incoming.collection === 'settings' ? stripPrivateSettings(incoming.data) : incoming.data
    const stored = await ledger.findOne({ userId, collection: incoming.collection, recordId: incoming.recordId })
    const result = mergeRecord(
      stored,
      { ...incoming, data },
      userId,
      new Date(),
    )
    if (!result.write) {
      rejected.push(result.record)
      continue
    }
    await ledger.updateOne(
      { userId, collection: incoming.collection, recordId: incoming.recordId },
      {
        $set: {
          userId,
          collection: incoming.collection,
          recordId: incoming.recordId,
          data: result.record.data,
          updatedAt: result.record.updatedAt,
          deletedAt: result.record.deletedAt ?? null,
          syncedAt: result.record.syncedAt,
        },
      },
      { upsert: true },
    )
    accepted.push(`${incoming.collection}:${incoming.recordId}`)
  }

  return {
    accepted,
    conflicts: rejected.map((row) => ({
      collection: row.collection,
      recordId: row.recordId,
      data: row.data,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt ?? null,
    })),
  }
}

function idCandidates(userId: string): Array<string | ObjectId> {
  const values: Array<string | ObjectId> = [userId]
  if (/^[a-f0-9]{24}$/i.test(userId)) values.push(new ObjectId(userId))
  return values
}

export async function deleteUserData(db: Db, userId: string): Promise<void> {
  const ids = idCandidates(userId)
  const objectIds = ids.filter((value): value is ObjectId => value instanceof ObjectId)
  await Promise.all([
    db.collection('ledger').deleteMany({ userId }),
    db.collection('session').deleteMany({ $or: [{ userId }, { userId: { $in: objectIds } }] }),
    db.collection('account').deleteMany({ $or: [{ userId }, { userId: { $in: objectIds } }] }),
    db.collection('user').deleteMany({ $or: [{ id: userId }, { _id: { $in: objectIds } }] }),
    db.collection('verification').deleteMany({ $or: [{ identifier: userId }, { value: userId }] }),
  ])
}
