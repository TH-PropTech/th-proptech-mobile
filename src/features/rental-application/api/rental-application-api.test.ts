import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import { createRentalApplicationMobile } from './rental-application-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: { post: vi.fn() },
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
      leaseDurationMonths: 12,
      occupation: 'Engineer',
      hasPets: false,
    })

    expect(apiClient.post).toHaveBeenCalledWith('/rental-applications', {
      apartmentId: 'apartment-1',
      packageId: 'pkg-12',
      packageVersion: 3,
      occupants: 2,
      moveInDate: '2030-01-01',
      leaseDurationMonths: 12,
      occupation: 'Engineer',
      hasPets: false,
    })
  })
})
