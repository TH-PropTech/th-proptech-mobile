import { describe, expect, it } from 'vitest'
import {
  canTenantPaySettlement,
  settlementLineLabel,
  settlementStatusLabel,
} from './settlement-state'
import { canConfirmHandover, canRecordHandover } from './handover-state'

describe('settlement labels never expose backend codes', () => {
  it('maps known line kinds to Vietnamese', () => {
    expect(settlementLineLabel('FIRST_RENT')).toBe('Tiền thuê kỳ đầu')
    expect(settlementLineLabel('DEPOSIT_TOPUP')).toBe('Tiền cọc bổ sung')
    expect(settlementLineLabel('TENANT_SERVICE_FEE')).toBe('Phí dịch vụ')
  })

  it('humanizes unknown or empty line kinds', () => {
    expect(settlementLineLabel('SOMETHING_NEW')).toBe('Khoản khác')
    expect(settlementLineLabel('')).toBe('Khoản khác')
  })

  it('humanizes unknown statuses', () => {
    expect(settlementStatusLabel('weird-status')).toBe('Đang cập nhật')
  })
})

describe('settlement and handover role gates', () => {
  it('only allows tenants to pay open settlements', () => {
    expect(canTenantPaySettlement('tenant', 'pending')).toBe(true)
    expect(canTenantPaySettlement('landlord', 'pending')).toBe(false)
    expect(canTenantPaySettlement('tenant', 'paid')).toBe(false)
    expect(settlementStatusLabel('overdue')).toBe('Quá hạn')
  })

  it('only allows the enabled landlord to record and tenant to confirm a recorded handover', () => {
    const handover = { revision: 1, handoverHash: 'hash' }
    expect(canRecordHandover('landlord', true, handover)).toBe(true)
    expect(canRecordHandover('landlord', false, handover)).toBe(false)
    expect(canConfirmHandover('tenant', handover)).toBe(true)
    expect(canConfirmHandover('landlord', handover)).toBe(true)
    expect(
      canConfirmHandover('landlord', {
        ...handover,
        landlordConfirmation: { at: 'a' },
      })
    ).toBe(false)
  })
})
