import { describe, expect, it } from 'vitest'
import { pickWinner, shouldApplyRemote } from './merge'

describe('sync merge', () => {
  it('keeps the record with the newer updatedAt', () => {
    const local = { id: '1', updatedAt: '2026-01-01T00:00:00.000Z', amount: 10 }
    const remote = { id: '1', updatedAt: '2026-01-02T00:00:00.000Z', amount: 20 }
    expect(pickWinner(local, remote).amount).toBe(20)
    expect(shouldApplyRemote(local, remote)).toBe(true)
  })

  it('keeps the local record when timestamps are equal', () => {
    const local = { id: '1', updatedAt: '2026-01-02T00:00:00.000Z', amount: 10 }
    const remote = { id: '1', updatedAt: '2026-01-02T00:00:00.000Z', amount: 20 }
    expect(pickWinner(local, remote).amount).toBe(10)
    expect(shouldApplyRemote(local, remote)).toBe(false)
  })

  it('applies a remote tombstone when it is newer', () => {
    const local = { id: '1', updatedAt: '2026-01-01T00:00:00.000Z', deletedAt: null }
    const remote = { id: '1', updatedAt: '2026-01-03T00:00:00.000Z', deletedAt: '2026-01-03T00:00:00.000Z' }
    expect(shouldApplyRemote(local, remote)).toBe(true)
    expect(pickWinner(local, remote).deletedAt).toBe(remote.deletedAt)
  })
})
