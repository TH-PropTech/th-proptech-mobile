import { describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  deleteLivingCostProfileMobile,
  getLivingCostProfilesMobile,
  saveLivingCostProfileMobile,
} from './living-cost-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    delete: vi.fn(),
    get: vi.fn(),
    post: vi.fn(),
  },
}))

describe('living cost mobile profile API', () => {
  it('saves a profile with the backend calculation inputs', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ _id: 'profile-1' })
    const payload = {
      name: 'CÄƒn há»™ gáº§n cÃ´ng ty',
      monthlyRent: 10_000_000,
    }

    await saveLivingCostProfileMobile(payload)

    expect(apiClient.post).toHaveBeenCalledWith(
      '/living-cost/profiles',
      payload
    )
  })

  it('loads and deletes profiles through authenticated endpoints', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ items: [], total: 0 })
    vi.mocked(apiClient.delete).mockResolvedValue(undefined)

    await getLivingCostProfilesMobile()
    await deleteLivingCostProfileMobile('profile-1')

    expect(apiClient.get).toHaveBeenCalledWith('/living-cost/profiles')
    expect(apiClient.delete).toHaveBeenCalledWith(
      '/living-cost/profiles/profile-1'
    )
  })
})
