import { describe, expect, it } from 'vitest'
import {
  getDepositStatusLabel,
  isDepositConflict,
  isDepositProviderUnsupported,
} from './deposit-action-state'

describe('isDepositConflict', () => {
  it('recognizes a 409 as a reload condition', () => {
    expect(isDepositConflict({ status: 409 })).toBe(true)
    expect(isDepositConflict({ status: 422 })).toBe(false)
  })

  it('rejects non-objects', () => {
    expect(isDepositConflict(null)).toBe(false)
    expect(isDepositConflict('409')).toBe(false)
  })
})

describe('isDepositProviderUnsupported', () => {
  it('matches 422 DEPOSIT_PROVIDER_NOT_SUPPORTED', () => {
    expect(
      isDepositProviderUnsupported({
        status: 422,
        body: { code: 'DEPOSIT_PROVIDER_NOT_SUPPORTED', message: 'x' },
      })
    ).toBe(true)
  })

  it('rejects other codes, other statuses, null body and non-objects', () => {
    expect(
      isDepositProviderUnsupported({ status: 422, body: { code: 'OTHER' } })
    ).toBe(false)
    expect(
      isDepositProviderUnsupported({
        status: 409,
        body: { code: 'DEPOSIT_PROVIDER_NOT_SUPPORTED' },
      })
    ).toBe(false)
    expect(isDepositProviderUnsupported({ status: 422, body: null })).toBe(
      false
    )
    expect(isDepositProviderUnsupported(undefined)).toBe(false)
  })
})

describe('getDepositStatusLabel', () => {
  it('maps known statuses to plain Vietnamese', () => {
    expect(getDepositStatusLabel('payment-pending')).toBe('Đang chờ thanh toán')
    expect(getDepositStatusLabel('released')).toBe('Đã chuyển cho chủ nhà')
    expect(getDepositStatusLabel('refunded')).toBe('Đã hoàn cho khách thuê')
  })

  it('never returns the raw code for an unknown status', () => {
    const label = getDepositStatusLabel('some-new-status')
    expect(label).toBe('Đang cập nhật')
    expect(label).not.toContain('some-new-status')
  })

  it('has no raw enum text in any label', () => {
    for (const status of [
      'draft',
      'accepted',
      'payment-pending',
      'paid',
      'applied-to-lease-security',
      'released',
      'refunded',
      'cancelled',
      'expired',
    ]) {
      const label = getDepositStatusLabel(status)
      expect(label).not.toMatch(/[A-Z]{3,}(_[A-Z0-9]+)+/)
      expect(label).not.toContain(status)
    }
  })
})
