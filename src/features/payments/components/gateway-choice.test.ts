import { describe, expect, it } from 'vitest'
import {
  defaultGateway,
  hasGatewayChoice,
  isMomoMethodAvailable,
  isPaymentResultUrl,
  momoLimitRange,
  preferredGateway,
  shouldOpenGateway,
} from './gateway-choice'

const mockOnly = [
  { provider: 'mock-bank' as const, label: 'Mock Bank', simulation: true },
]
const gateways = [
  { provider: 'momo' as const, label: 'MoMo', simulation: false },
  { provider: 'zalopay' as const, label: 'ZaloPay', simulation: false },
]
const mocbankOnly = [
  { provider: 'mocbank' as const, label: 'Ví Mộc', simulation: false },
]

describe('mobile gateway choice', () => {
  it('shows the chooser only when a real gateway is enabled', () => {
    expect(hasGatewayChoice(mockOnly)).toBe(false)
    expect(hasGatewayChoice(gateways)).toBe(true)
    expect(hasGatewayChoice(mocbankOnly)).toBe(true)
  })

  it('defaults to the first enabled provider, else mock-bank', () => {
    expect(defaultGateway(gateways)).toBe('momo')
    expect(defaultGateway([])).toBe('mock-bank')
  })

  it('opens only external gateway URLs automatically', () => {
    expect(
      shouldOpenGateway({ provider: 'zalopay', deepLink: 'https://z.example' })
    ).toBe(true)
    expect(
      shouldOpenGateway({ provider: 'mocbank', deepLink: 'https://b.example' })
    ).toBe(true)
    expect(
      shouldOpenGateway({ provider: 'mock-bank', deepLink: 'mockbank://pay' })
    ).toBe(false)
    expect(shouldOpenGateway({ provider: 'momo', deepLink: '' })).toBe(false)
  })

  it('recognizes the backend mobile return deep link', () => {
    expect(
      isPaymentResultUrl('thproptech://payment-result?status=succeeded&txRef=x')
    ).toBe(true)
    expect(isPaymentResultUrl('thproptech://contracts/1')).toBe(false)
  })

  it('checks MoMo method limits inclusively', () => {
    const card = { minAmount: 1_000, maxAmount: 10_000_000 }

    expect(isMomoMethodAvailable(card, 10_000_000)).toBe(true)
    expect(isMomoMethodAvailable(card, 10_000_001)).toBe(false)
    expect(isMomoMethodAvailable(card, 999)).toBe(false)
    expect(momoLimitRange(card)).toContain('10.000.000')
  })

  it('prefers Ví Mộc for screens without a chooser, else the server default', () => {
    expect(preferredGateway([...gateways, ...mocbankOnly])).toBe('mocbank')
    expect(preferredGateway(gateways)).toBeUndefined()
    expect(preferredGateway(mockOnly)).toBeUndefined()
  })
})
