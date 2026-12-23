import { describe, expect, it } from 'vitest'
import { incomingWins, mergeRecord, stripPrivateSettings } from './syncLogic.js'

describe('server last-write-wins', () => {
  it('accepts a newer incoming record', () => {
    expect(incomingWins('2026-02-02T00:00:00.000Z', '2026-02-01T00:00:00.000Z')).toBe(true)
  })

  it('keeps the stored record on a tie', () => {
    const stored = {
      collection: 'expenses',
      recordId: 'e1',
      data: { amount: 10 },
      updatedAt: '2026-02-01T00:00:00.000Z',
      userId: 'u1',
      syncedAt: new Date('2026-02-01T00:00:00.000Z'),
    }
    const result = mergeRecord(
      stored,
      {
        collection: 'expenses',
        recordId: 'e1',
        data: { amount: 99 },
        updatedAt: '2026-02-01T00:00:00.000Z',
      },
      'u1',
      new Date(),
    )
    expect(result.write).toBe(false)
    expect(result.record.data.amount).toBe(10)
  })

  it('strips PIN fields from settings', () => {
    expect(
      stripPrivateSettings({
        name: 'Madhan',
        pinEnabled: true,
        pinSalt: 'salt',
        pinHash: 'hash',
      }),
    ).toEqual({ name: 'Madhan' })
  })
})
