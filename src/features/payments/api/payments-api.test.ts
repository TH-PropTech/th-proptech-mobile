import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  getMobilePayments,
  initMobileRent,
  linkMobileWallet,
} from './payments-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

describe('mobile payments API', () => {
  beforeEach(() => vi.clearAllMocks())

  it('keeps provider payment and wallet linkage outside platform custody', async () => {
    vi.mocked(apiClient.get).mockResolvedValue([])
    vi.mocked(apiClient.post).mockResolvedValue({ status: 'pending' })

    await getMobilePayments('contract-1')
    await initMobileRent('payment-1')
    await linkMobileWallet()

    expect(apiClient.get).toHaveBeenCalledWith(
      '/payments?contractId=contract-1'
    )
    expect(apiClient.post).toHaveBeenCalledWith('/bank/rent/init', {
      paymentId: 'payment-1',
    })
    expect(apiClient.post).toHaveBeenCalledWith('/bank/wallet/link', {})
  })
})
