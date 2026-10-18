import { describe, expect, it } from 'vitest'
import {
  DEPOSIT_PROVIDER_UNSUPPORTED_MESSAGE,
  isDepositConflict,
} from './deposit-action-state'

// Full state coverage lives in deposit-action-state.test.ts.
describe('DepositActionCard conflict handling', () => {
  it('recognizes a 409 as a reload condition', () => {
    expect(isDepositConflict({ status: 409 })).toBe(true)
    expect(isDepositConflict({ status: 422 })).toBe(false)
  })

  it('explains the Ví Mộc-only rule without a raw error code', () => {
    expect(DEPOSIT_PROVIDER_UNSUPPORTED_MESSAGE).toContain('Ví Mộc')
    expect(DEPOSIT_PROVIDER_UNSUPPORTED_MESSAGE).not.toContain('DEPOSIT_')
  })
})
