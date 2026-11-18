import { useEffect, useState } from 'react'
import {
  getMobilePaymentProviders,
  type MobilePaymentChoice,
  type MobilePaymentProviderOption,
  type MomoMethodOption,
  type MomoPaymentMethod,
  type PaymentProviderName,
  type ZalopayMethodOption,
  type ZalopayPaymentMethod,
} from '../api/payments-api'
import {
  defaultGateway,
  isMomoMethodAvailable,
  momoLimitRange,
} from './gateway-choice'

export interface GatewayChoice {
  providers: MobilePaymentProviderOption[]
  provider: PaymentProviderName | null
  setProvider: (provider: PaymentProviderName) => void
  momoMethods: MomoMethodOption[]
  momoMethod: MomoPaymentMethod
  setMomoMethod: (method: MomoPaymentMethod) => void
  zalopayMethods: ZalopayMethodOption[]
  zalopayMethod: ZalopayPaymentMethod
  setZalopayMethod: (method: ZalopayPaymentMethod) => void
  loaded: boolean
  error: string | null
  retry: () => void
  /** Lựa chọn gửi lên backend cho lần tạo phiên thanh toán này. */
  choice: MobilePaymentChoice
  /** Cảnh báo khi cách thanh toán MoMo đang chọn không nhận số tiền này; null khi hợp lệ. */
  limitNoteFor: (amount: number) => string | null
}

export function buildPaymentChoice(
  provider: PaymentProviderName | null,
  momoMethod: MomoPaymentMethod,
  zalopayMethod: ZalopayPaymentMethod
): MobilePaymentChoice {
  if (!provider) return {}
  if (provider === 'momo') return { provider, momoMethod }
  if (provider === 'zalopay' && zalopayMethod !== 'all') {
    return { provider, zalopayMethod }
  }
  return { provider }
}

/**
 * Tải danh sách cổng thanh toán và giữ lựa chọn của người dùng (cổng, cách MoMo, cách
 * ZaloPay). Dùng chung cho tiền cọc và tiền thuê hằng tháng, giống bộ chọn trên web.
 */
export function useGatewayChoice(purpose?: 'deposit'): GatewayChoice {
  const [providers, setProviders] = useState<MobilePaymentProviderOption[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [provider, setProvider] = useState<PaymentProviderName | null>(null)
  const [momoMethod, setMomoMethod] = useState<MomoPaymentMethod>('wallet')
  const [zalopayMethod, setZalopayMethod] =
    useState<ZalopayPaymentMethod>('all')

  useEffect(() => {
    let active = true
    setError(null)
    getMobilePaymentProviders(purpose)
      .then(list => {
        if (!active) return
        if (list.length === 0) {
          setError('Chưa có cổng thanh toán khả dụng.')
          return
        }
        setProviders(list)
        setProvider(defaultGateway(list))
        setLoaded(true)
      })
      .catch(() => {
        if (active) setError('Không tải được cổng thanh toán.')
      })
    return (): void => {
      active = false
    }
  }, [attempt, purpose])

  const momoMethods =
    provider === 'momo'
      ? ((providers.find(option => option.provider === 'momo')?.methods as
          | MomoMethodOption[]
          | undefined) ?? [])
      : []
  const zalopayMethods =
    provider === 'zalopay'
      ? ((providers.find(option => option.provider === 'zalopay')?.methods as
          | ZalopayMethodOption[]
          | undefined) ?? [])
      : []
  const chosenMomoMethod = momoMethods.find(
    option => option.method === momoMethod
  )

  return {
    providers,
    provider,
    setProvider,
    momoMethods,
    momoMethod,
    setMomoMethod,
    zalopayMethods,
    zalopayMethod,
    setZalopayMethod,
    loaded,
    error,
    retry: () => setAttempt(count => count + 1),
    choice: buildPaymentChoice(provider, momoMethod, zalopayMethod),
    limitNoteFor: amount =>
      chosenMomoMethod && !isMomoMethodAvailable(chosenMomoMethod, amount)
        ? `${chosenMomoMethod.label} chỉ nhận ${momoLimitRange(chosenMomoMethod)}`
        : null,
  }
}
