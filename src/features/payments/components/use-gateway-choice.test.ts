import { describe, expect, it, vi } from 'vitest'
import { buildPaymentChoice } from './use-gateway-choice'

// The real api-client pulls in react-native, which vitest cannot parse.
vi.mock('@/shared/api/api-client', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}))

describe('buildPaymentChoice', () => {
  it('sends nothing when no gateway is chosen yet', () => {
    expect(buildPaymentChoice(null, 'wallet', 'all')).toEqual({})
  })

  it('adds the MoMo method only for MoMo', () => {
    expect(buildPaymentChoice('momo', 'wallet', 'all')).toEqual({
      provider: 'momo',
      momoMethod: 'wallet',
    })
    expect(buildPaymentChoice('zalopay', 'wallet', 'all')).toEqual({
      provider: 'zalopay',
    })
  })

  it('adds the ZaloPay method only when it is not the default "all"', () => {
    expect(buildPaymentChoice('zalopay', 'wallet', 'all')).toEqual({
      provider: 'zalopay',
    })
    expect(buildPaymentChoice('zalopay', 'wallet', 'atm' as never)).toEqual({
      provider: 'zalopay',
      zalopayMethod: 'atm',
    })
    expect(buildPaymentChoice('mock-bank', 'wallet', 'all')).toEqual({
      provider: 'mock-bank',
    })
  })
})
