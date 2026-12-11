import { describe, expect, it, vi } from 'vitest'

import { buildJourneyItems } from './journey-items'

vi.mock('react-native', () => ({}))
vi.mock('@/shared/api/api-client', () => ({
  apiClient: { get: vi.fn() },
}))

describe('buildJourneyItems', () => {
  it('groups contracts with matching bookings and payments into separate JourneyItems', () => {
    const items = buildJourneyItems('landlord', {
      kycStatus: 'verified',
      bookings: [
        {
          id: 'b-1',
          propertyId: 'p-1',
          propertyTitle: 'Vinhomes Smart City - 2PN',
          visitAt: '15/06/2026 14:00',
          method: 'onsite',
          status: 'confirmed',
          consultant: 'TVV',
        },
        {
          id: 'b-2',
          propertyId: 'p-2',
          propertyTitle: 'Masteri West Heights - Studio',
          visitAt: '16/06/2026 10:00',
          method: 'onsite',
          status: 'pending',
          consultant: 'TVV',
        },
      ],
      contracts: [
        {
          _id: 'c-1',
          contractCode: 'HD-001',
          propertyTitle: 'Vinhomes Smart City - 2PN',
          status: 'active',
          tenantId: 't-1',
          landlordId: 'l-1',
          monthlyRent: 14500000,
          deposit: 14500000,
          signedByTenant: true,
          signedByLandlord: true,
          contractHash: '0xabc',
          blockchainAddress: null,
        },
      ],
      payments: [
        {
          _id: 'pm-1',
          contractId: 'c-1',
          description: 'Tiền thuê tháng 1',
          amount: 14500000,
          dueDate: '2026-06-20',
          status: 'paid',
          txRef: 'REF-001',
          txHash: '0xdef',
          ledgerStatus: 'confirmed',
        },
      ],
    })

    expect(items).toHaveLength(2)
    expect(items[0]).toMatchObject({
      id: 'contract-c-1',
      kind: 'contract',
      contractId: 'c-1',
      propertyTitle: 'Vinhomes Smart City - 2PN',
      code: 'HD-001',
      statusLabel: 'Đang hiệu lực',
      isClosed: false,
    })
    expect(items[0]?.bookings).toHaveLength(1)
    expect(items[0]?.payments).toHaveLength(1)
    expect(items[0]?.records).toHaveLength(2)

    expect(items[1]).toMatchObject({
      id: 'booking-b-2',
      kind: 'booking',
      contractId: null,
      bookingId: 'b-2',
      propertyTitle: 'Masteri West Heights - Studio',
      isClosed: false,
    })
  })
})
