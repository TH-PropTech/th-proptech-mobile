import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  acceptChangeRequest,
  cancelChangeRequest,
  getChangeRequests,
  rejectChangeRequest,
} from './change-requests-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}))

describe('mobile change requests API', () => {
  beforeEach(() => vi.clearAllMocks())

  it('uses the contract-scoped endpoints', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({})
    vi.mocked(apiClient.post).mockResolvedValue({})
    await getChangeRequests('c1')
    await acceptChangeRequest('c1', 'r1')
    await rejectChangeRequest('c1', 'r1', 'Không đồng ý')
    await cancelChangeRequest('c1', 'r1', 'Nhầm')
    expect(apiClient.get).toHaveBeenCalledWith('/contracts/c1/change-requests')
    expect(apiClient.post).toHaveBeenNthCalledWith(
      1,
      '/contracts/c1/change-requests/r1/accept',
      {}
    )
    expect(apiClient.post).toHaveBeenNthCalledWith(
      2,
      '/contracts/c1/change-requests/r1/reject',
      { reason: 'Không đồng ý' }
    )
    expect(apiClient.post).toHaveBeenNthCalledWith(
      3,
      '/contracts/c1/change-requests/r1/cancel',
      { reason: 'Nhầm' }
    )
  })
})
