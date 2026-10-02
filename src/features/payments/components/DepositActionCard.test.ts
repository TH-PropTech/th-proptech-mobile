import { describe, expect, it } from 'vitest'
import { isDepositConflict } from './deposit-action-state'

describe('DepositActionCard conflict handling', () => {
  it('recognizes a 409 as a reload condition', () => {
    expect(isDepositConflict({ status: 409 })).toBe(true)
    expect(isDepositConflict({ status: 422 })).toBe(false)
  })
})
