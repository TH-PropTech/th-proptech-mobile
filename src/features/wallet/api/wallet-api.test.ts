import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  getMobileWallet,
  getMobileWalletTransactions,
  linkMobileWallet,
} from './wallet-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

describe('mobile wallet API', () => {
  beforeEach(() => vi.clearAllMocks())

  it('reads the wallet and a short statement', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({})

    await getMobileWallet()
    await getMobileWalletTransactions()

    expect(apiClient.get).toHaveBeenCalledWith('/wallet')
    expect(apiClient.get).toHaveBeenCalledWith('/wallet/transactions?limit=5')
  })

  it('links the Ví Mộc account through the wallet endpoint', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({})
    const input = { accountNumber: '812345678901' }

    await linkMobileWallet(input)

    expect(apiClient.post).toHaveBeenCalledWith('/wallet/link', input)
  })
})
