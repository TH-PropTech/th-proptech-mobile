import { useEffect, useState } from 'react'
import { AppState, Linking, Pressable, Text, View } from 'react-native'
import {
  consentMobileDeposit,
  getMobileDepositAgreement,
  getMobileDepositPaymentRequest,
  type MobileDepositAgreement,
  type MobilePaymentInit,
  initMobileDeposit,
} from '../api/payments-api'
import { isDepositConflict } from './deposit-action-state'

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

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state): void => {
      if (state === 'active') {
        void getMobileDepositAgreement(agreement._id)
          .then(onRefresh)
          .catch(() => undefined)
      }
    })
    return (): void => subscription.remove()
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
    setBusy(true)
    setError(null)
    try {
      const next = await initMobileDeposit(agreement._id)
      setRequest(next)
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

  const loadExistingRequest = async (): Promise<void> => {
    setRequest(await getMobileDepositPaymentRequest(agreement._id))
  }

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <Text className="text-sm font-bold text-fg">
        Tiền cọc · {agreement.amount.toLocaleString('vi-VN')} đ
      </Text>
      <Text className="text-xs text-muted">Trạng thái: {agreement.status}</Text>
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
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
      {agreement.status === 'accepted' ||
      agreement.status === 'payment-pending' ? (
        <Pressable
          disabled={busy}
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
              ? void Linking.openURL(request.deepLink)
              : void loadExistingRequest()
          }
          className="rounded-xl border border-primary/30 bg-primary-soft p-3"
        >
          <Text className="text-center text-xs font-bold text-primary">
            Mở ứng dụng ngân hàng · {request.transferContent}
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
