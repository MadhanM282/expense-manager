export interface MergeableRecord {
  updatedAt?: string
  deletedAt?: string | null
}

export function compareUpdatedAt(a?: string, b?: string): number {
  return (a ?? '').localeCompare(b ?? '')
}

export function pickWinner<T extends MergeableRecord>(local: T | undefined, remote: T): T {
  if (!local) return remote
  return compareUpdatedAt(remote.updatedAt, local.updatedAt) > 0 ? remote : local
}

export function shouldApplyRemote<T extends MergeableRecord>(local: T | undefined, remote: T): boolean {
  if (!local) return true
  return compareUpdatedAt(remote.updatedAt, local.updatedAt) > 0
}

export function isDeleted(record: { deletedAt?: string | null } | undefined): boolean {
  return Boolean(record?.deletedAt)
}
