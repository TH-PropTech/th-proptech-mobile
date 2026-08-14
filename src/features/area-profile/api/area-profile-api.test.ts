import { describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import { getAreaProfileForApartmentMobile } from './area-profile-api'
vi.mock('@/shared/api/api-client', () => ({ apiClient: { get: vi.fn() } }))
describe('area profile mobile API', () => {
  it('loads profile by apartment id', async () => {
    vi.mocked(apiClient.get).mockResolvedValue(null)
    await getAreaProfileForApartmentMobile('apartment-1')
    expect(apiClient.get).toHaveBeenCalledWith(
      '/area-profiles/apartment/apartment-1'
    )
  })
})
