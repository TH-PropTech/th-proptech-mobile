import { describe, expect, it } from 'vitest'
import {
  completeSmartCaReconciliation,
  createSmartCaIdempotencyKey,
  createSmartCaReconciliationState,
  formatSmartCaCountdown,
  getSmartCaRemainingMs,
  isTerminalSmartCaStatus,
  planSmartCaReconciliation,
  resolvePostSubmitState,
} from './smartca-sign-state'

describe('SmartCA signing state', () => {
  it('rotates keys only after terminal states', () => {
    expect(createSmartCaIdempotencyKey()).not.toBe(
      createSmartCaIdempotencyKey()
    )
    expect(isTerminalSmartCaStatus('expired')).toBe(true)
    expect(isTerminalSmartCaStatus('pending')).toBe(false)
    expect(resolvePostSubmitState('pending', 'key-1').idempotencyKey).toBe(
      'key-1'
    )
    expect(resolvePostSubmitState(null, 'key-1').idempotencyKey).toBe('key-1')
    expect(resolvePostSubmitState('expired', 'key-1').idempotencyKey).not.toBe(
      'key-1'
    )
  })

  it('never carries credentials in post-submit state', () => {
    expect(Object.keys(resolvePostSubmitState('pending', 'key-1'))).toEqual([
      'idempotencyKey',
    ])
  })

  it('calculates and formats a safe local countdown', () => {
    const now = Date.parse('2026-01-01T00:00:00.000Z')
    expect(getSmartCaRemainingMs('2026-01-01T00:01:30.000Z', now)).toBe(90_000)
    expect(getSmartCaRemainingMs('not-a-date', now)).toBe(0)
    expect(formatSmartCaCountdown(90_000)).toBe('01:30')
    expect(formatSmartCaCountdown(1)).toBe('00:01')
    expect(formatSmartCaCountdown(-500)).toBe('00:00')
  })

  it('deduplicates signals while reconciliation is in flight', () => {
    const state = createSmartCaReconciliationState()
    const first = planSmartCaReconciliation(state, 'native-callback', 10_000)
    const duplicate = planSmartCaReconciliation(first.state, 'manual', 10_001)

    expect(first.shouldStart).toBe(true)
    expect(duplicate.shouldStart).toBe(false)
    expect(
      completeSmartCaReconciliation(first.state).reconciliationInFlight
    ).toBe(false)
  })

  it('applies foreground cooldown and handles expiry only once', () => {
    const state = createSmartCaReconciliationState()
    const first = planSmartCaReconciliation(state, 'foreground', 10_000)
    const completed = completeSmartCaReconciliation(first.state)
    const tooSoon = planSmartCaReconciliation(completed, 'foreground', 14_999)
    const afterCooldown = planSmartCaReconciliation(
      completed,
      'foreground',
      15_000
    )
    const expiry = planSmartCaReconciliation(completed, 'expiry', 20_000)
    const expiryAgain = planSmartCaReconciliation(
      completeSmartCaReconciliation(expiry.state),
      'expiry',
      21_000
    )

    expect(tooSoon.shouldStart).toBe(false)
    expect(afterCooldown.shouldStart).toBe(true)
    expect(expiry.shouldStart).toBe(true)
    expect(expiryAgain.shouldStart).toBe(false)
  })
})
