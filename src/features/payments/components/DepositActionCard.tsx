import { useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import {
  consentMobileDeposit,
  getMobileDepositAgreement,
  getMobileDepositPaymentRequest,
  initMobileDeposit,
  type MobileDepositAgreement,
  type MobilePaymentInit,
} from '../api/payments-api'
import {
  DEPOSIT_PROVIDER_UNSUPPORTED_MESSAGE,
  getDepositStatusLabel,
  isDepositConflict,
  isDepositProviderUnsupported,
  resolveDepositCardMode,
} from './deposit-action-state'
import { shouldOpenGateway } from './gateway-choice'
import { GatewayChooser } from './GatewayChooser'
import { useGatewayChoice } from './use-gateway-choice'
import { usePaymentReturn } from './use-payment-return'
import type { MobileContractFlow } from '@/features/contracts/api/contracts-api'

export interface DepositActionCardProps {
  agreement: MobileDepositAgreement
  onRefresh: (agreement: MobileDepositAgreement) => void
  contractStatus?: string | null
  viewerRole?: 'tenant' | 'landlord' | null
  flow?: MobileContractFlow | null
}

export function DepositActionCard({
  agreement,
  onRefresh,
  contractStatus,
  viewerRole,
  flow,
}: DepositActionCardProps): React.ReactElement {
  const card = resolveDepositCardMode({
    agreementStatus: agreement.status,
    contractStatus,
    viewerRole,
    flow,
  })
  const [request, setRequest] = useState<MobilePaymentInit | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const gateway = useGatewayChoice('deposit')
  const limitNote = gateway.limitNoteFor(agreement.amount)

  // Returning from the gateway reloads canonical state.
  usePaymentReturn(() => {
    void getMobileDepositAgreement(agreement._id)
      .then(onRefresh)
      .catch(() => undefined)
  })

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
    if (!gateway.provider) return
    setBusy(true)
    setError(null)
    try {
      const next = await initMobileDeposit(agreement._id, gateway.choice)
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
        Tiền đặt cọc · {agreement.amount.toLocaleString('vi-VN')} đ
      </Text>
      <Text className="text-xs text-muted">
        Trạng thái: {getDepositStatusLabel(agreement.status)}
      </Text>
      {card.note ? (
        <Text className="text-xs leading-5 text-muted">{card.note}</Text>
      ) : null}
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      {card.mode === 'consent' ? (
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
      {card.mode === 'pay' ? (
        <GatewayChooser
          gateway={gateway}
          amount={agreement.amount}
          busy={busy}
        />
      ) : null}
      {card.mode === 'pay' ? (
        <Pressable
          disabled={
            busy || !gateway.loaded || !gateway.provider || limitNote !== null
          }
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
