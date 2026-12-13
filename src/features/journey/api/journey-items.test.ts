import { describe, expect, it, vi } from 'vitest'

import {
  buildJourneyItems,
  CONTRACT_STATUS_META,
  getContractActionLabel,
} from './journey-items'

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

  it('filters contracts by role when currentUserId is provided (#22)', () => {
    const contracts = [
      {
        _id: 'c-tenant',
        contractCode: 'HD-T',
        propertyTitle: 'Căn hộ thuê',
        status: 'active' as const,
        tenantId: 'u-me',
        landlordId: 'u-other',
        monthlyRent: 8_000_000,
        deposit: 16_000_000,
        signedByTenant: true,
        signedByLandlord: true,
        contractHash: null,
        blockchainAddress: null,
      },
      {
        _id: 'c-landlord',
        contractCode: 'HD-L',
        propertyTitle: 'Căn hộ cho thuê',
        status: 'active' as const,
        tenantId: 'u-other',
        landlordId: 'u-me',
        monthlyRent: 12_000_000,
        deposit: 24_000_000,
        signedByTenant: true,
        signedByLandlord: true,
        contractHash: null,
        blockchainAddress: null,
      },
    ]

    const tenantItems = buildJourneyItems('tenant', {
      currentUserId: 'u-me',
      kycStatus: 'verified',
      bookings: [],
      contracts,
      payments: [],
    })
    expect(tenantItems.map(i => i.contractId)).toEqual(['c-tenant'])

    const landlordItems = buildJourneyItems('landlord', {
      currentUserId: 'u-me',
      kycStatus: 'verified',
      bookings: [],
      contracts,
      payments: [],
    })
    expect(landlordItems.map(i => i.contractId)).toEqual(['c-landlord'])
  })

  it('exports CONTRACT_STATUS_META and getContractActionLabel matching web rules', () => {
    expect(CONTRACT_STATUS_META['fully-signed-pending-deposit']).toEqual({
      label: 'Đã ký, chờ đặt cọc',
      tone: 'warning',
    })
    expect(CONTRACT_STATUS_META.completed).toEqual({
      label: 'Đã hoàn tất',
      tone: 'success',
    })
    expect(getContractActionLabel('awaiting-signature', 'tenant', false)).toBe(
      'Ký hợp đồng'
    )
    expect(getContractActionLabel('awaiting-signature', 'tenant', true)).toBe(
      'Xem hợp đồng'
    )
    expect(
      getContractActionLabel('fully-signed-pending-deposit', 'tenant', true)
    ).toBe('Thanh toán cọc')
    expect(
      getContractActionLabel('fully-signed-pending-deposit', 'landlord', true)
    ).toBe('Xem hợp đồng')
  })
})
