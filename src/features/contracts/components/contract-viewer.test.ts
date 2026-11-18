import { describe, expect, it } from 'vitest'
import type { MobileContractSettlement } from '../api/contracts-api'
import {
  canRecordMoveOut,
  resolveContractViewerRole,
  skipsMoveOutHandover,
} from './contract-viewer'

const contract = { tenantId: 'u-tenant', landlordId: 'u-landlord' }

const settlement = (completedAt: string | null): MobileContractSettlement => ({
  id: 's1',
  status: 'paid',
  total: 0,
  dueAt: '2030-01-01T00:00:00.000Z',
  lines: [],
  handover: { revision: 1, completedAt, handoverHash: 'h' },
})

describe('resolveContractViewerRole', () => {
  it('treats a dual-role account renting this apartment as the tenant', () => {
    expect(resolveContractViewerRole(contract, 'u-tenant')).toBe('tenant')
  })

  it('treats the contract landlord as landlord', () => {
    expect(resolveContractViewerRole(contract, 'u-landlord')).toBe('landlord')
  })

  it('returns null before load or for a non-party', () => {
    expect(resolveContractViewerRole(null, 'u-tenant')).toBeNull()
    expect(resolveContractViewerRole(contract, undefined)).toBeNull()
    expect(resolveContractViewerRole(contract, 'someone-else')).toBeNull()
  })
})

describe('canRecordMoveOut', () => {
  const done = settlement('2030-01-02T00:00:00.000Z')

  it('allows the landlord on an active or terminated contract after move-in', () => {
    expect(canRecordMoveOut('landlord', 'active', done)).toBe(true)
    expect(canRecordMoveOut('landlord', 'terminated', done)).toBe(true)
  })

  it('rejects tenants, other statuses and unfinished move-in handovers', () => {
    expect(canRecordMoveOut('tenant', 'active', done)).toBe(false)
    expect(canRecordMoveOut(null, 'active', done)).toBe(false)
    expect(canRecordMoveOut('landlord', 'completed', done)).toBe(false)
    expect(canRecordMoveOut('landlord', 'active', settlement(null))).toBe(false)
    expect(canRecordMoveOut('landlord', 'active', null)).toBe(false)
  })
})

describe('skipsMoveOutHandover (BLDS 2015 Đ.328 k.2)', () => {
  const noHandover: MobileContractSettlement = {
    ...settlement(null),
    handover: null,
  }

  it('skips only a terminated contract whose move-in handover was never recorded', () => {
    expect(skipsMoveOutHandover('terminated', noHandover)).toBe(true)
    expect(skipsMoveOutHandover('active', noHandover)).toBe(false)
    expect(skipsMoveOutHandover('terminated', settlement(null))).toBe(false)
    expect(skipsMoveOutHandover('terminated', null)).toBe(false)
  })
})
