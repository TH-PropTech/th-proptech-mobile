import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  getMobileWallet,
  getMobileWalletBanks,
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

  it('reads the wallet, banks and a short statement', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({})

    await getMobileWallet()
    await getMobileWalletBanks()
    await getMobileWalletTransactions()

    expect(apiClient.get).toHaveBeenCalledWith('/wallet')
    expect(apiClient.get).toHaveBeenCalledWith('/wallet/banks')
    expect(apiClient.get).toHaveBeenCalledWith('/wallet/transactions?limit=5')
  })

  it('links the bank account through the wallet endpoint', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({})
    const input = {
      bankCode: 'VCB',
      accountNumber: '0123456789',
      accountHolder: 'NGUYEN VAN A',
    }

    await linkMobileWallet(input)

    expect(apiClient.post).toHaveBeenCalledWith('/wallet/link', input)
  })
})
