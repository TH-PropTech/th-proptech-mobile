import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import { mobileRepository } from './repository'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), delete: vi.fn(), patch: vi.fn() },
}))

describe('mobileRepository.getMyListings', () => {
  beforeEach(() => vi.clearAllMocks())

  it('requests the landlord format and returns the items', async () => {
    const items = [{ id: 'a1', priceMonthly: 9000000, area: 65 }]
    vi.mocked(apiClient.get).mockResolvedValueOnce(items)
    const result = await mobileRepository.getMyListings()
    expect(apiClient.get).toHaveBeenCalledWith(
      '/apartments/my-listings?format=landlord'
    )
    expect(result).toEqual(items)
  })

  it('returns [] when the API returns nothing', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(null)
    expect(await mobileRepository.getMyListings()).toEqual([])
  })

  it('propagates request failures so the screen can show an error', async () => {
    vi.mocked(apiClient.get).mockRejectedValueOnce(new Error('network'))
    await expect(mobileRepository.getMyListings()).rejects.toThrow('network')
  })
})
