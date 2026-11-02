import type {
  MobilePaymentInit,
  MomoMethodOption,
  MobilePaymentProviderOption,
  PaymentProviderName,
} from '../api/payments-api'

const EXTERNAL_GATEWAYS: readonly PaymentProviderName[] = [
  'momo',
  'zalopay',
  'mocbank',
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

/** True when `amount` fits a MoMo method's per-order limits. */
export function isMomoMethodAvailable(
  option: Pick<MomoMethodOption, 'minAmount' | 'maxAmount'>,
  amount: number
): boolean {
  return amount >= option.minAmount && amount <= option.maxAmount
}

/** `1.000 đ – 10.000.000 đ` */
export function momoLimitRange(
  option: Pick<MomoMethodOption, 'minAmount' | 'maxAmount'>
): string {
  const vnd = (value: number): string => `${value.toLocaleString('vi-VN')} đ`
  return `${vnd(option.minAmount)} – ${vnd(option.maxAmount)}`
}

/**
 * Settlement, rent and invoice screens have no chooser: use Ví Mộc when the
 * backend exposes it, otherwise leave the pick to the server default.
 */
export function preferredGateway(
  providers: MobilePaymentProviderOption[]
): PaymentProviderName | undefined {
  return providers.find(option => option.provider === 'mocbank')?.provider
}
