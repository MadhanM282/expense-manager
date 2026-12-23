import { z } from 'zod'
import { SYNC_COLLECTIONS } from './collections.js'

export const syncRecordSchema = z.object({
  collection: z.enum(SYNC_COLLECTIONS),
  recordId: z.string().min(1).max(120),
  data: z.record(z.string(), z.unknown()),
  updatedAt: z.string().min(10).max(40),
  deletedAt: z.string().min(10).max(40).nullable().optional(),
})

export const pushSchema = z.object({
  records: z.array(syncRecordSchema).max(500),
})

export const pullQuerySchema = z.object({
  since: z.string().max(80).optional(),
})
