import { useEffect, useState } from 'react'
import { AppState, Linking, Pressable, Text, View } from 'react-native'
import {
  consentMobileDeposit,
  getMobileDepositAgreement,
  getMobileDepositPaymentRequest,
  getMobilePaymentProviders,
  type MobileDepositAgreement,
  type MobilePaymentInit,
  type MobilePaymentProviderOption,
  type MomoMethodOption,
  type MomoPaymentMethod,
  type ZalopayMethodOption,
  type ZalopayPaymentMethod,
  type PaymentProviderName,
  initMobileDeposit,
} from '../api/payments-api'
import {
  DEPOSIT_PROVIDER_UNSUPPORTED_MESSAGE,
  getDepositStatusLabel,
  isDepositConflict,
  isDepositProviderUnsupported,
} from './deposit-action-state'
import {
  defaultGateway,
  hasGatewayChoice,
  isMomoMethodAvailable,
  isPaymentResultUrl,
  momoLimitRange,
  shouldOpenGateway,
} from './gateway-choice'

export interface DepositActionCardProps {
  agreement: MobileDepositAgreement
  onRefresh: (agreement: MobileDepositAgreement) => void
}

export function DepositActionCard({
  agreement,
  onRefresh,
}: DepositActionCardProps): React.ReactElement {
  const [request, setRequest] = useState<MobilePaymentInit | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [providers, setProviders] = useState<MobilePaymentProviderOption[]>([])
  const [providersLoaded, setProvidersLoaded] = useState(false)
  const [providersError, setProvidersError] = useState<string | null>(null)
  const [providersAttempt, setProvidersAttempt] = useState(0)
  const [provider, setProvider] = useState<PaymentProviderName | null>(null)
  const [momoMethod, setMomoMethod] = useState<MomoPaymentMethod>('wallet')
  const [zalopayMethod, setZalopayMethod] =
    useState<ZalopayPaymentMethod>('all')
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
  const limitNote =
    chosenMomoMethod &&
    !isMomoMethodAvailable(chosenMomoMethod, agreement.amount)
      ? `${chosenMomoMethod.label} chỉ nhận ${momoLimitRange(chosenMomoMethod)}`
      : null

  useEffect(() => {
    let active = true
    setProvidersError(null)
    getMobilePaymentProviders('deposit')
      .then(list => {
        if (!active) return
        if (list.length === 0) {
          setProvidersError('Chưa có cổng thanh toán khả dụng.')
          return
        }
        setProviders(list)
        setProvider(defaultGateway(list))
        setProvidersLoaded(true)
      })
      .catch(() => {
        if (active) {
          setProvidersError('Không tải được cổng thanh toán.')
        }
      })
    return (): void => {
      active = false
    }
  }, [providersAttempt])

  // Returning from the gateway (app focus or thproptech://payment-result)
  // reloads canonical state; the return query is never trusted.
  useEffect(() => {
    const reload = (): void => {
      void getMobileDepositAgreement(agreement._id)
        .then(onRefresh)
        .catch(() => undefined)
    }
    const appState = AppState.addEventListener('change', (state): void => {
      if (state === 'active') reload()
    })
    const deepLink = Linking.addEventListener('url', ({ url }): void => {
      if (isPaymentResultUrl(url)) reload()
    })
    return (): void => {
      appState.remove()
      deepLink.remove()
    }
  }, [agreement._id, onRefresh])

  const consent = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      const next = await consentMobileDeposit(
        agreement._id,
        agreement.contentRevision,
        agreement.contentHash
      )
      onRefresh(next)
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : 'Không thể xác nhận cọc.'
      )
    } finally {
      setBusy(false)
    }
  }

  const requestPayment = async (): Promise<void> => {
    if (!provider) return
    setBusy(true)
    setError(null)
    try {
      const next = await initMobileDeposit(
        agreement._id,
        provider === 'momo'
          ? { provider, momoMethod }
          : provider === 'zalopay' && zalopayMethod !== 'all'
            ? { provider, zalopayMethod }
            : { provider }
      )
      setRequest(next)
      if (shouldOpenGateway(next)) openLink(next.deepLink)
    } catch (cause: unknown) {
      if (isDepositConflict(cause)) {
        try {
          const refreshed = await getMobileDepositAgreement(agreement._id)
          onRefresh(refreshed)
        } catch (refreshError: unknown) {
          setError(
            refreshError instanceof Error
              ? refreshError.message
              : 'Không tải lại được thỏa thuận cọc.'
          )
        }
      } else if (isDepositProviderUnsupported(cause)) {
        setError(DEPOSIT_PROVIDER_UNSUPPORTED_MESSAGE)
      } else {
        setError(
          cause instanceof Error
            ? cause.message
            : 'Không thể tạo yêu cầu thanh toán.'
        )
      }
    } finally {
      setBusy(false)
    }
  }

  const openLink = (url: string): void => {
    Linking.openURL(url).catch(() => {
      setError('Không mở được ứng dụng thanh toán')
    })
  }

  const loadExistingRequest = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      setRequest(await getMobileDepositPaymentRequest(agreement._id))
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Không tải được yêu cầu thanh toán.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <Text className="text-sm font-bold text-fg">
        Tiền cọc · {agreement.amount.toLocaleString('vi-VN')} đ
      </Text>
      <Text className="text-xs text-muted">
        Trạng thái: {getDepositStatusLabel(agreement.status)}
      </Text>
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      {providersError ? (
        <View className="gap-1">
          <Text className="text-xs text-danger">{providersError}</Text>
          <Pressable
            accessibilityLabel="Tải lại cổng thanh toán"
            onPress={() => setProvidersAttempt(count => count + 1)}
          >
            <Text className="text-xs font-bold text-primary">Thử lại</Text>
          </Pressable>
        </View>
      ) : null}
      {agreement.status === 'draft' ? (
        <Pressable
          disabled={busy}
          onPress={() => void consent()}
          className="rounded-xl bg-primary p-3 disabled:opacity-50"
        >
          <Text className="text-center text-xs font-bold text-white">
            Đồng ý thỏa thuận cọc
          </Text>
        </Pressable>
      ) : null}
      {(agreement.status === 'accepted' ||
        agreement.status === 'payment-pending') &&
      hasGatewayChoice(providers) ? (
        <View
          accessibilityRole="radiogroup"
          className="flex-row flex-wrap gap-2"
        >
          {providers.map(option => {
            const selected = option.provider === provider
            return (
              <Pressable
                key={option.provider}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: busy }}
                accessibilityLabel={option.label}
                disabled={busy}
                onPress={() => setProvider(option.provider)}
                className={`rounded-xl border px-3 py-2 ${selected ? 'border-primary bg-primary-soft' : 'border-border bg-surface'}`}
              >
                <Text
                  className={`text-xs font-bold ${selected ? 'text-primary' : 'text-fg'}`}
                >
                  {option.label}
                </Text>
              </Pressable>
            )
          })}
        </View>
      ) : null}
      {(agreement.status === 'accepted' ||
        agreement.status === 'payment-pending') &&
      momoMethods.length > 0 ? (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Cách thanh toán MoMo"
          className="gap-2"
        >
          {momoMethods.map(option => {
            const selected = option.method === momoMethod
            const available = isMomoMethodAvailable(option, agreement.amount)
            return (
              <Pressable
                key={option.method}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: busy || !available }}
                accessibilityLabel={option.label}
                disabled={busy || !available}
                onPress={() => setMomoMethod(option.method)}
                className={`rounded-xl border px-3 py-2 ${selected ? 'border-primary bg-primary-soft' : 'border-border bg-surface'} ${available ? '' : 'opacity-50'}`}
              >
                <Text
                  className={`text-xs font-bold ${selected ? 'text-primary' : 'text-fg'}`}
                >
                  {option.label}
                </Text>
                <Text className="text-[10px] text-muted">
                  {available
                    ? `Hạn mức ${momoLimitRange(option)}`
                    : `Vượt hạn mức (${momoLimitRange(option)})`}
                </Text>
              </Pressable>
            )
          })}
        </View>
      ) : null}
      {(agreement.status === 'accepted' ||
        agreement.status === 'payment-pending') &&
      zalopayMethods.length > 0 ? (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Cách thanh toán ZaloPay"
          className="gap-2"
        >
          {zalopayMethods.map(option => {
            const selected = option.method === zalopayMethod
            return (
              <Pressable
                key={option.method}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: busy }}
                accessibilityLabel={option.label}
                disabled={busy}
                onPress={() => setZalopayMethod(option.method)}
                className={`rounded-xl border px-3 py-2 ${selected ? 'border-primary bg-primary-soft' : 'border-border bg-surface'}`}
              >
                <Text
                  className={`text-xs font-bold ${selected ? 'text-primary' : 'text-fg'}`}
                >
                  {option.label}
                </Text>
              </Pressable>
            )
          })}
        </View>
      ) : null}
      {limitNote ? (
        <Text className="text-xs text-warning">{limitNote}</Text>
      ) : null}
      {agreement.status === 'accepted' ||
      agreement.status === 'payment-pending' ? (
        <Pressable
          disabled={busy || !providersLoaded || !provider || limitNote !== null}
          onPress={() => void requestPayment()}
          className="rounded-xl bg-primary p-3 disabled:opacity-50"
        >
          <Text className="text-center text-xs font-bold text-white">
            Yêu cầu thanh toán
          </Text>
        </Pressable>
      ) : null}
      {request ? (
        <Pressable
          onPress={() =>
            request.deepLink
              ? openLink(request.deepLink)
              : void loadExistingRequest()
          }
          className="rounded-xl border border-primary/30 bg-primary-soft p-3"
        >
          <Text className="text-center text-xs font-bold text-primary">
            {shouldOpenGateway(request)
              ? 'Mở lại cổng thanh toán'
              : `Mở ứng dụng ngân hàng · ${request.transferContent ?? request.txRef}`}
          </Text>
        </Pressable>
      ) : null}
      {agreement.receiptCode ? (
        <Text className="text-xs text-success">
          Biên nhận: {agreement.receiptCode}
        </Text>
      ) : null}
    </View>
  )
}
