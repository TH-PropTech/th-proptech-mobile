import { describe, expect, it } from 'vitest'
import {
  canTenantPaySettlement,
  settlementStatusLabel,
} from './settlement-state'
import { canConfirmHandover, canRecordHandover } from './handover-state'

describe('settlement and handover role gates', () => {
  it('only allows tenants to pay open settlements', () => {
    expect(canTenantPaySettlement('tenant', 'pending')).toBe(true)
    expect(canTenantPaySettlement('landlord', 'pending')).toBe(false)
    expect(canTenantPaySettlement('tenant', 'paid')).toBe(false)
    expect(settlementStatusLabel('overdue')).toBe('Quá hạn')
  })

  it('only allows the enabled landlord to record and tenant to confirm', () => {
    const handover = { revision: 1, handoverHash: 'hash' }
    expect(canRecordHandover('landlord', true, handover)).toBe(true)
    expect(canRecordHandover('landlord', false, handover)).toBe(false)
    expect(canConfirmHandover('tenant', handover)).toBe(true)
    expect(canConfirmHandover('landlord', handover)).toBe(false)
  })
})
