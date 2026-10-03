import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MobileSmartCaSigningSession } from '../api/contracts-api'
import {
  createSmartCaIdempotencyKey,
  formatSmartCaCountdown,
  getSmartCaRemainingMs,
  isTerminalSmartCaStatus,
  resolvePostSubmitState,
  SMARTCA_POLL_INTERVAL_MS,
  startSmartCaPolling,
} from './smartca-sign-state'

function makeSession(
  status: MobileSmartCaSigningSession['status'],
  expiresAt: string
): MobileSmartCaSigningSession {
  return {
    id: 'session-1',
    contractId: 'contract-1',
    signerId: 'user-1',
    signerRole: 'tenant',
    artifactHash: 'hash',
    providerTransactionId: 'tx-1',
    status,
    expiresAt,
  }
}

describe('SmartCA signing state', () => {
  it('rotates keys after terminal states', () => {
    expect(createSmartCaIdempotencyKey()).not.toBe(
      createSmartCaIdempotencyKey()
    )
    expect(isTerminalSmartCaStatus('expired')).toBe(true)
    expect(isTerminalSmartCaStatus('pending')).toBe(false)
  })

  describe('resolvePostSubmitState', () => {
    it('keeps the same idempotency key while the session is still pending', () => {
      expect(resolvePostSubmitState('pending', 'key-1').idempotencyKey).toBe(
        'key-1'
      )
    })

    it('keeps the same idempotency key when the request failed before a status came back', () => {
      expect(resolvePostSubmitState(null, 'key-1').idempotencyKey).toBe('key-1')
    })

    it('rotates the idempotency key after a terminal status like expired', () => {
      expect(
        resolvePostSubmitState('expired', 'key-1').idempotencyKey
      ).not.toBe('key-1')
    })

    it('rotates the idempotency key for every retryable terminal status', () => {
      for (const status of ['rejected', 'cancelled', 'expired'] as const) {
        expect(resolvePostSubmitState(status, 'key-1').idempotencyKey).not.toBe(
          'key-1'
        )
      }
    })

    it('never carries credentials in the post-submit state', () => {
      expect(Object.keys(resolvePostSubmitState('pending', 'key-1'))).toEqual([
        'idempotencyKey',
      ])
    })
  })

  describe('countdown helpers', () => {
    const now = Date.parse('2026-01-01T00:00:00.000Z')

    it('returns remaining milliseconds until expiry', () => {
      expect(getSmartCaRemainingMs('2026-01-01T00:01:30.000Z', now)).toBe(
        90_000
      )
    })

    it('clamps to zero once expired', () => {
      expect(getSmartCaRemainingMs('2025-12-31T23:59:00.000Z', now)).toBe(0)
    })

    it('treats an unparsable expiry as already expired', () => {
      expect(getSmartCaRemainingMs('not-a-date', now)).toBe(0)
    })

    it('formats mm:ss with zero padding', () => {
      expect(formatSmartCaCountdown(90_000)).toBe('01:30')
      expect(formatSmartCaCountdown(5_000)).toBe('00:05')
      expect(formatSmartCaCountdown(15 * 60_000)).toBe('15:00')
    })

    it('rounds partial seconds up and never goes negative', () => {
      expect(formatSmartCaCountdown(1)).toBe('00:01')
      expect(formatSmartCaCountdown(0)).toBe('00:00')
      expect(formatSmartCaCountdown(-500)).toBe('00:00')
    })
  })

  describe('startSmartCaPolling', () => {
    const FAR_FUTURE = '2999-01-01T00:00:00.000Z'

    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))
    })
    afterEach(() => vi.useRealTimers())

    it('polls every interval and reports each session', async () => {
      const pending = makeSession('pending', FAR_FUTURE)
      const poll = vi.fn().mockResolvedValue(pending)
      const onSession = vi.fn()
      const stop = startSmartCaPolling({
        expiresAt: FAR_FUTURE,
        poll,
        onSession,
      })

      await vi.advanceTimersByTimeAsync(SMARTCA_POLL_INTERVAL_MS)
      await vi.advanceTimersByTimeAsync(SMARTCA_POLL_INTERVAL_MS)

      expect(poll).toHaveBeenCalledTimes(2)
      expect(onSession).toHaveBeenCalledTimes(2)
      stop()
    })

    it('stops polling after a terminal status such as signed', async () => {
      const poll = vi
        .fn()
        .mockResolvedValueOnce(makeSession('pending', FAR_FUTURE))
        .mockResolvedValueOnce(makeSession('signed', FAR_FUTURE))
      const onSession = vi.fn()
      startSmartCaPolling({ expiresAt: FAR_FUTURE, poll, onSession })

      await vi.advanceTimersByTimeAsync(SMARTCA_POLL_INTERVAL_MS * 5)

      expect(poll).toHaveBeenCalledTimes(2)
      expect(onSession).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'signed' })
      )
    })

    it('stops polling when the returned stop function is called', async () => {
      const poll = vi.fn().mockResolvedValue(makeSession('pending', FAR_FUTURE))
      const stop = startSmartCaPolling({
        expiresAt: FAR_FUTURE,
        poll,
        onSession: vi.fn(),
      })

      stop()
      await vi.advanceTimersByTimeAsync(SMARTCA_POLL_INTERVAL_MS * 3)

      expect(poll).not.toHaveBeenCalled()
    })

    it('ignores a response that arrives after stop', async () => {
      let resolvePoll: (value: MobileSmartCaSigningSession) => void = () => {}
      const poll = vi.fn().mockReturnValue(
        new Promise<MobileSmartCaSigningSession>(resolve => {
          resolvePoll = resolve
        })
      )
      const onSession = vi.fn()
      const stop = startSmartCaPolling({
        expiresAt: FAR_FUTURE,
        poll,
        onSession,
      })

      await vi.advanceTimersByTimeAsync(SMARTCA_POLL_INTERVAL_MS)
      stop()
      resolvePoll(makeSession('signed', FAR_FUTURE))
      await vi.advanceTimersByTimeAsync(0)

      expect(onSession).not.toHaveBeenCalled()
    })

    it('does not start a new poll while the previous one is in flight', async () => {
      const poll = vi.fn().mockReturnValue(new Promise(() => {}))
      const stop = startSmartCaPolling({
        expiresAt: FAR_FUTURE,
        poll,
        onSession: vi.fn(),
      })

      await vi.advanceTimersByTimeAsync(SMARTCA_POLL_INTERVAL_MS * 4)

      expect(poll).toHaveBeenCalledTimes(1)
      stop()
    })

    it('keeps polling after a transient error and reports it', async () => {
      const failure = new Error('network')
      const poll = vi
        .fn()
        .mockRejectedValueOnce(failure)
        .mockResolvedValueOnce(makeSession('signed', FAR_FUTURE))
      const onSession = vi.fn()
      const onError = vi.fn()
      startSmartCaPolling({ expiresAt: FAR_FUTURE, poll, onSession, onError })

      await vi.advanceTimersByTimeAsync(SMARTCA_POLL_INTERVAL_MS * 2)

      expect(onError).toHaveBeenCalledWith(failure)
      expect(onSession).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'signed' })
      )
    })

    it('does not poll when the session is already expired', async () => {
      const poll = vi.fn()
      startSmartCaPolling({
        expiresAt: '2025-12-31T23:59:59.000Z',
        poll,
        onSession: vi.fn(),
      })

      await vi.advanceTimersByTimeAsync(SMARTCA_POLL_INTERVAL_MS * 2)

      expect(poll).not.toHaveBeenCalled()
    })

    it('stops polling once the expiry time passes', async () => {
      const expiresAt = new Date(
        Date.now() + SMARTCA_POLL_INTERVAL_MS * 2 + 500
      ).toISOString()
      const poll = vi.fn().mockResolvedValue(makeSession('pending', expiresAt))
      startSmartCaPolling({ expiresAt, poll, onSession: vi.fn() })

      await vi.advanceTimersByTimeAsync(SMARTCA_POLL_INTERVAL_MS * 6)

      expect(poll).toHaveBeenCalledTimes(2)
    })
  })
})
