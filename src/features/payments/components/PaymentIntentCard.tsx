import { Ionicons } from '@expo/vector-icons'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import type { MobilePayment, MobilePaymentInit } from '../api/payments-api'
import { themeColors } from '@/shared/config/theme'
import { formatPaymentDescription } from '../lib/payment-labels'
import {
  accruedInterestNote,
  canPayPayment,
  paymentStatusLabel,
  paymentTypeLabel,
  penaltyBreakdown,
  waivedNote,
} from './late-penalty-state'

interface PaymentIntentCardProps {
  payment: MobilePayment
  simulation: boolean
  intent: MobilePaymentInit | null
  busy: boolean
  /** Lý do chưa thể tạo phiên (ví dụ cách MoMo đang chọn không nhận số tiền này); null khi tạo được. */
  blockedReason?: string | null
  onPay: () => void
}

export function PaymentIntentCard({
  payment,
  simulation,
  intent,
  busy,
  blockedReason = null,
  onPay,
}: PaymentIntentCardProps): React.ReactElement {
  const expired = intent
    ? new Date(intent.expiresAt).getTime() <= Date.now()
    : false
  const canPay = canPayPayment(payment) && !expired && !blockedReason
  const interestNote = accruedInterestNote(payment)
  const breakdown = penaltyBreakdown(payment)
  const waived = waivedNote(payment)

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-1">
          {payment.type === 'penalty' ? (
            <Text className="self-start rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-bold text-warning">
              {paymentTypeLabel(payment.type)}
            </Text>
          ) : null}
          <Text className="text-sm font-bold text-fg">
            {formatPaymentDescription(payment.description)}
          </Text>
          <Text className="text-xs text-muted">
            {payment.amount.toLocaleString('vi-VN')} đ ·{' '}
            {paymentStatusLabel(payment.status)}
          </Text>
        </View>
        {simulation ? (
          <Text className="rounded-full bg-warning-soft px-2 py-1 text-[10px] font-bold text-warning">
            Chế độ thử nghiệm
          </Text>
        ) : null}
      </View>
      {interestNote ? (
        <Text className="text-xs text-warning">{interestNote}</Text>
      ) : null}
      {breakdown ? (
        <Text className="text-xs text-muted">{breakdown}</Text>
      ) : null}
      {waived ? <Text className="text-xs text-muted">{waived}</Text> : null}
      {intent &&
      !expired &&
      payment.status !== 'paid' &&
      payment.status !== 'waived' ? (
        <Text className="text-xs text-info">
          Đang chờ callback nhà cung cấp · mã {intent.txRef}
        </Text>
      ) : null}
      {expired ? (
        <Text className="text-xs text-danger">
          Phiên thanh toán đã hết hạn, hãy tạo phiên mới.
        </Text>
      ) : null}
      {blockedReason && payment.status !== 'paid' ? (
        <Text className="text-xs text-warning">{blockedReason}</Text>
      ) : null}
      {payment.status === 'paid' ? (
        <Text className="flex-row items-center text-xs font-semibold text-success">
          <Ionicons
            name="checkmark-circle-outline"
            size={15}
            color={themeColors.success}
          />{' '}
          Đã ghi nhận
        </Text>
      ) : payment.status === 'waived' ? null : (
        <Pressable
          accessibilityRole="button"
          disabled={!canPay || busy}
          onPress={onPay}
          className="min-h-11 flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4 disabled:opacity-50"
        >
          {busy ? (
            <ActivityIndicator color={themeColors.onPrimary} />
          ) : (
            <Ionicons
              name="card-outline"
              size={17}
              color={themeColors.onPrimary}
            />
          )}
          <Text className="text-xs font-bold text-on-primary">
            Tạo phiên thanh toán
          </Text>
        </Pressable>
      )}
    </View>
  )
}
