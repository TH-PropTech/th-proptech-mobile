import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import { getMobileContracts } from '@/features/contracts/api/contracts-api'
import { getMobilePaymentsBatch } from '@/features/payments/api/payments-api'
import { getRentalApplicationsMobile } from '@/features/rental-application/api/rental-application-api'
import { loadJourneySnapshot } from './journey-items'

vi.mock('react-native', () => ({}))
vi.mock('@/shared/api/api-client', () => ({ apiClient: { get: vi.fn() } }))
vi.mock('@/features/contracts/api/contracts-api', () => ({
  getMobileContracts: vi.fn(),
}))
vi.mock('@/features/payments/api/payments-api', () => ({
  getMobilePaymentsBatch: vi.fn(),
}))
vi.mock(
  '@/features/rental-application/api/rental-application-api',
  async importOriginal => ({
    ...(await importOriginal<object>()),
    getRentalApplicationsMobile: vi.fn(),
    resolveApartmentTitles: vi.fn(async () => undefined),
  })
)

const contract = (id: string): never =>
  ({
    _id: id,
    status: 'active',
    tenantId: 't-1',
    landlordId: 'l-1',
    apartmentId: `apt-${id}`,
    monthlyRent: 5_000_000,
    depositAmount: 10_000_000,
  }) as never

describe('loadJourneySnapshot', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.get).mockResolvedValue({ items: [] })
    vi.mocked(getRentalApplicationsMobile).mockResolvedValue([])
  })

  it('calls each list endpoint once and payments once with every contract id', async () => {
    vi.mocked(getMobileContracts).mockResolvedValue([
      contract('c-1'),
      contract('c-2'),
    ])
    vi.mocked(getMobilePaymentsBatch).mockResolvedValue([])

    const snapshot = await loadJourneySnapshot('tenant', 'verified')

    expect(apiClient.get).toHaveBeenCalledTimes(1)
    expect(apiClient.get).toHaveBeenCalledWith('/bookings/my?limit=100')
    expect(getMobileContracts).toHaveBeenCalledTimes(1)
    expect(getRentalApplicationsMobile).toHaveBeenCalledTimes(1)
    expect(getMobilePaymentsBatch).toHaveBeenCalledTimes(1)
    expect(getMobilePaymentsBatch).toHaveBeenCalledWith(['c-1', 'c-2'])
    expect(snapshot.contracts).toHaveLength(2)
    expect(snapshot.items).toHaveLength(2)
  })

  it('skips payments when there is no contract', async () => {
    vi.mocked(getMobileContracts).mockResolvedValue([])

    const snapshot = await loadJourneySnapshot('landlord', 'verified')

    expect(apiClient.get).toHaveBeenCalledWith('/bookings/landlord?limit=100')
    expect(getMobilePaymentsBatch).not.toHaveBeenCalled()
    expect(snapshot.payments).toEqual([])
  })

  it('keeps the items when the payments batch fails', async () => {
    vi.mocked(getMobileContracts).mockResolvedValue([contract('c-1')])
    vi.mocked(getMobilePaymentsBatch).mockRejectedValue(new Error('400'))

    const snapshot = await loadJourneySnapshot('tenant', 'verified')

    expect(snapshot.payments).toEqual([])
    expect(snapshot.items).toHaveLength(1)
  })
})
