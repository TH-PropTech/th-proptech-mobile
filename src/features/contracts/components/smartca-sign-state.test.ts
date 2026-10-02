import { describe, expect, it } from 'vitest'
import {
  createSmartCaIdempotencyKey,
  isTerminalSmartCaStatus,
  resolvePostSubmitState,
} from './smartca-sign-state'

describe('SmartCA signing state', () => {
  it('rotates keys after terminal states', () => {
    expect(createSmartCaIdempotencyKey()).not.toBe(
      createSmartCaIdempotencyKey()
    )
    expect(isTerminalSmartCaStatus('expired')).toBe(true)
    expect(isTerminalSmartCaStatus('pending')).toBe(false)
  })

  describe('resolvePostSubmitState', () => {
    it('always clears the credentials entered for the request', () => {
      expect(resolvePostSubmitState('pending', 'key-1')).toMatchObject({
        password: '',
        otp: '',
      })
      expect(resolvePostSubmitState(null, 'key-1')).toMatchObject({
        password: '',
        otp: '',
      })
    })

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
  })
})
