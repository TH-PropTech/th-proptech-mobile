import { describe, expect, it, vi } from 'vitest'
import { buildJourney } from './journey-api'
import type { MobileContract } from '@/features/contracts/api/contracts-api'

vi.mock('@/shared/api/api-client', () => ({ apiClient: { get: vi.fn() } }))

const contract = (status: MobileContract['status']): MobileContract => ({
  _id: 'c1',
  contractCode: 'HD-1',
  propertyTitle: 'Căn A',
  status,
  tenantId: 't',
  landlordId: 'l',
  monthlyRent: 10,
  deposit: 20,
  signedByTenant: false,
  signedByLandlord: false,
  contractHash: null,
  blockchainAddress: null,
})

const base = { kycStatus: 'verified' as const, bookings: [], payments: [] }

describe('buildJourney', () => {
  it('starts at the visit step when there is no booking or contract', () => {
    const j = buildJourney('tenant', { ...base, contracts: [] })
    expect(j.steps.map(s => s.status)).toEqual([
      'completed',
      'current',
      'upcoming',
      'upcoming',
      'upcoming',
      'upcoming',
    ])
    expect(j.contracts).toEqual([])
  })

  it('moves to the contract step before the deposit (sign first)', () => {
    const j = buildJourney('tenant', {
      ...base,
      contracts: [contract('awaiting-signature')],
    })
    expect(j.steps.find(s => s.status === 'current')?.id).toBe('contract')
    expect(j.contracts[0]?.code).toBe('HD-1')
  })

  it('orders signing before deposit and waits on deposit once fully signed', () => {
    const j = buildJourney('tenant', {
      ...base,
      contracts: [
        {
          ...contract('fully-signed-pending-deposit'),
          signedByTenant: true,
          signedByLandlord: true,
        },
      ],
    })
    expect(j.steps.map(s => s.id)).toEqual([
      'kyc',
      'visit',
      'contract',
      'deposit',
      'payment',
      'handover',
    ])
    expect(j.steps.find(s => s.id === 'contract')?.status).toBe('completed')
    expect(j.steps.find(s => s.status === 'current')?.id).toBe('deposit')
  })

  it('marks KYC as the current step for an unverified landlord', () => {
    const j = buildJourney('landlord', {
      ...base,
      kycStatus: 'not-started',
      contracts: [],
    })
    expect(j.steps[0]?.status).toBe('current')
  })
})
