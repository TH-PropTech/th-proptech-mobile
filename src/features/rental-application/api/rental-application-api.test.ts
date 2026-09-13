import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  createRentalApplicationMobile,
  getRentalApplicationContextMobile,
} from './rental-application-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: { post: vi.fn(), get: vi.fn() },
}))

describe('mobile rental application API', () => {
  beforeEach(() => vi.clearAllMocks())

  it('preserves the package snapshot reference in the application request', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ _id: 'application-1' })

    await createRentalApplicationMobile({
      apartmentId: 'apartment-1',
      packageId: 'pkg-12',
      packageVersion: 3,
      occupants: 2,
      moveInDate: '2030-01-01',
      occupation: 'Engineer',
      hasPets: false,
      disclosureVersion: 'rental-review-v1',
      acknowledgedDisclosureIds: [
        'listing-terms',
        'pre-contract-request',
        'future-payment-and-signing',
      ],
    })

    expect(apiClient.post).toHaveBeenCalledWith('/rental-applications', {
      apartmentId: 'apartment-1',
      packageId: 'pkg-12',
      packageVersion: 3,
      occupants: 2,
      moveInDate: '2030-01-01',
      occupation: 'Engineer',
      hasPets: false,
      disclosureVersion: 'rental-review-v1',
      acknowledgedDisclosureIds: [
        'listing-terms',
        'pre-contract-request',
        'future-payment-and-signing',
      ],
    })
  })

  it('loads server-owned context before opening the review sheet', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ enabled: true })
    await getRentalApplicationContextMobile('apartment-1')
    expect(apiClient.get).toHaveBeenCalledWith(
      '/rental-applications/context/apartment-1'
    )
  })
})
