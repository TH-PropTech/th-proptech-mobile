import type {
  MobilePaymentInit,
  MobilePaymentProviderOption,
  PaymentProviderName,
} from '../api/payments-api'

const EXTERNAL_GATEWAYS: readonly PaymentProviderName[] = [
  'vnpay',
  'momo',
  'zalopay',
]

/** Chooser only appears when the backend enables at least one real gateway. */
export function hasGatewayChoice(
  providers: MobilePaymentProviderOption[]
): boolean {
  return providers.some(option => !option.simulation)
}

/** Default selection mirrors the backend default (first enabled provider). */
export function defaultGateway(
  providers: MobilePaymentProviderOption[]
): PaymentProviderName {
  return providers[0]?.provider ?? 'mock-bank'
}

/** Real gateway pages open straight away; Mock Bank keeps its manual card. */
export function shouldOpenGateway(
  init: Pick<MobilePaymentInit, 'provider' | 'deepLink'>
): boolean {
  return (
    Boolean(init.deepLink) &&
    init.provider !== undefined &&
    EXTERNAL_GATEWAYS.includes(init.provider)
  )
}

/** `thproptech://payment-result?...` is the backend's mobile return target. */
export function isPaymentResultUrl(url: string): boolean {
  return url.startsWith('thproptech://payment-result')
}
