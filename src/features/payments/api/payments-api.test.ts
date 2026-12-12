import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  getMobileDepositAgreement,
  getMobilePaymentProviders,
  getMobilePayments,
  getMobilePaymentsBatch,
  initMobileDeposit,
  initMobileRent,
} from './payments-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

describe('mobile payments API', () => {
  beforeEach(() => vi.clearAllMocks())

  it('keeps provider payment outside platform custody', async () => {
    vi.mocked(apiClient.get).mockResolvedValue([])
    vi.mocked(apiClient.post).mockResolvedValue({ status: 'pending' })

    await getMobilePayments('contract-1')
    await initMobileRent('payment-1')

    expect(apiClient.get).toHaveBeenCalledWith(
      '/payments?contractId=contract-1'
    )
    expect(apiClient.post).toHaveBeenCalledWith('/bank/rent/init', {
      paymentId: 'payment-1',
      clientChannel: 'mobile',
    })
  })

  it('sends zalopayMethod only for ZaloPay', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ status: 'pending' })

    await initMobileDeposit('deposit-1', {
      provider: 'zalopay',
      zalopayMethod: 'card',
    })
    await initMobileRent('payment-1', {
      provider: 'momo',
      zalopayMethod: 'card',
    })

    expect(apiClient.post).toHaveBeenCalledWith('/bank/deposit/init', {
      depositAgreementId: 'deposit-1',
      provider: 'zalopay',
      zalopayMethod: 'card',
      clientChannel: 'mobile',
    })
    expect(apiClient.post).toHaveBeenCalledWith(
      expect.stringContaining('/rent/init'),
      expect.not.objectContaining({ zalopayMethod: 'card' })
    )
  })

  it('sends momoMethod only for MoMo', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ status: 'pending' })

    await initMobileDeposit('deposit-1', {
      provider: 'momo',
      momoMethod: 'atm',
    })
    await initMobileRent('payment-1', {
      provider: 'zalopay',
      momoMethod: 'atm',
    })

    expect(apiClient.post).toHaveBeenCalledWith('/bank/deposit/init', {
      depositAgreementId: 'deposit-1',
      provider: 'momo',
      momoMethod: 'atm',
      clientChannel: 'mobile',
    })
    expect(apiClient.post).toHaveBeenCalledWith(
      expect.stringContaining('/rent/init'),
      expect.not.objectContaining({ momoMethod: 'atm' })
    )
  })

  it('sends the chosen gateway with the mobile channel', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ status: 'pending' })
    vi.mocked(apiClient.get).mockResolvedValue([])

    await initMobileDeposit('deposit-1', { provider: 'momo' })
    await initMobileRent('payment-1', { provider: 'zalopay' })
    await getMobilePaymentProviders()

    expect(apiClient.post).toHaveBeenCalledWith('/bank/deposit/init', {
      depositAgreementId: 'deposit-1',
      provider: 'momo',
      clientChannel: 'mobile',
    })
    expect(apiClient.post).toHaveBeenCalledWith('/bank/rent/init', {
      paymentId: 'payment-1',
      provider: 'zalopay',
      clientChannel: 'mobile',
    })
    expect(apiClient.get).toHaveBeenCalledWith('/bank/providers')
  })

  it('asks for deposit-capable gateways when purpose is deposit', async () => {
    vi.mocked(apiClient.get).mockResolvedValue([])

    await getMobilePaymentProviders('deposit')

    expect(apiClient.get).toHaveBeenCalledWith(
      '/bank/providers?purpose=deposit'
    )
  })

  it('encodes ids containing special characters in the path and query', async () => {
    vi.mocked(apiClient.get).mockResolvedValue([])

    const trickyId = 'c/1?&=#id'
    await getMobilePayments(trickyId)
    await getMobileDepositAgreement(trickyId)

    expect(apiClient.get).toHaveBeenCalledWith(
      `/payments?contractId=${encodeURIComponent(trickyId)}`
    )
    expect(apiClient.get).toHaveBeenCalledWith(
      `/deposit-agreements/${encodeURIComponent(trickyId)}`
    )
  })

  describe('getMobilePaymentsBatch', () => {
    it('skips the request when there is no contract', async () => {
      await expect(getMobilePaymentsBatch([])).resolves.toEqual([])
      expect(apiClient.get).not.toHaveBeenCalled()
    })

    it('splits 51 ids into two requests and concatenates the results', async () => {
      vi.mocked(apiClient.get)
        .mockResolvedValueOnce([{ _id: 'p1' }])
        .mockResolvedValueOnce([{ _id: 'p2' }])
      const ids = Array.from({ length: 51 }, (_, i) => `c${i}`)

      const result = await getMobilePaymentsBatch(ids)

      expect(apiClient.get).toHaveBeenCalledTimes(2)
      expect(apiClient.get).toHaveBeenLastCalledWith(
        '/payments?contractIds=c50'
      )
      expect(result.map(p => p._id)).toEqual(['p1', 'p2'])
    })

    it('encodes every id but keeps the comma separator', async () => {
      vi.mocked(apiClient.get).mockResolvedValue([])
      await getMobilePaymentsBatch(['a,b', 'c&d'])
      expect(apiClient.get).toHaveBeenCalledWith(
        `/payments?contractIds=${encodeURIComponent('a,b')},${encodeURIComponent('c&d')}`
      )
    })
  })
})
