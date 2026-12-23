export interface SyncRecordInput {
  collection: string
  recordId: string
  data: Record<string, unknown>
  updatedAt: string
  deletedAt?: string | null
}

export interface StoredSyncRecord extends SyncRecordInput {
  userId: string
  syncedAt: Date
}

export function incomingWins(incomingUpdatedAt: string, storedUpdatedAt?: string): boolean {
  if (!storedUpdatedAt) return true
  return incomingUpdatedAt > storedUpdatedAt
}

export function mergeRecord(
  stored: StoredSyncRecord | null,
  incoming: SyncRecordInput,
  userId: string,
  syncedAt: Date,
): { write: boolean; record: StoredSyncRecord } {
  if (!stored) {
    return {
      write: true,
      record: { ...incoming, userId, syncedAt, deletedAt: incoming.deletedAt ?? null },
    }
  }
  if (incomingWins(incoming.updatedAt, stored.updatedAt)) {
    return {
      write: true,
      record: { ...incoming, userId, syncedAt, deletedAt: incoming.deletedAt ?? null },
    }
  }
  return { write: false, record: stored }
}

export function stripPrivateSettings(data: Record<string, unknown>): Record<string, unknown> {
  const next = { ...data }
  delete next.pinEnabled
  delete next.pinSalt
  delete next.pinHash
  return next
}
