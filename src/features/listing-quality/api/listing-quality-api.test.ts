import { describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import { getListingQualityScoreMobile } from './listing-quality-api'
vi.mock('@/shared/api/api-client', () => ({ apiClient: { get: vi.fn() } }))
describe('listing quality mobile API', () => {
  it('loads owner quality through the apartment endpoint', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ score: 80 })
    await getListingQualityScoreMobile('apartment-1')
    expect(apiClient.get).toHaveBeenCalledWith(
      '/apartments/apartment-1/quality'
    )
  })
})
