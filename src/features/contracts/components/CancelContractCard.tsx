import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { Button } from '@/shared/ui/button'
import { cancelMobileContractBeforeActive } from '../api/contracts-api'
import {
  CANCEL_CONFIRM_WARNING,
  CANCEL_VS_TERMINATE_BASIS,
  CANCEL_VS_TERMINATE_CANCEL,
  CANCEL_VS_TERMINATE_TERMINATE,
} from '../lib/cancel-vs-terminate-copy'
import { readApiErrorCode } from './use-contract-termination'

const ERROR_MESSAGES: Record<string, string> = {
  DEPOSIT_CANCELLATION_NOT_ALLOWED:
    'Tiền cọc đã được ghi nhận: hợp đồng đã có hiệu lực, chỉ chấm dứt được.',
  CONTRACT_ALREADY_FULLY_SIGNED:
    'Hai bên đã ký xong nên hợp đồng đã giao kết và không hủy được nữa, chỉ chấm dứt hợp đồng.',
  DEPOSIT_ACCESS_DENIED: 'Bạn không phải một bên của hợp đồng này.',
  DEPOSIT_PAYMENT_IN_PROGRESS:
    'Khách đang thanh toán tiền cọc. Vui lòng thử lại sau ít phút.',
}

export const CANCEL_CONTRACT_EXPLANATION =
  'Hợp đồng chưa được hai bên ký đủ nên chưa giao kết. Lúc này bên nào cũng có thể hủy: không ai bị mất cọc hay phải đền cọc, và căn hộ được mở lại cho người khác thuê. Khi hai bên đã ký đủ thì không hủy được nữa, chỉ chấm dứt hợp đồng.'

/** Khoản 9 Điều 12 mẫu hợp đồng: trước khi cả hai bên ký, mỗi bên được hủy. */
export const CANCEL_CONTRACT_LEGAL_BASIS =
  'Căn cứ: khoản 9 Điều 12 hợp đồng thuê; Điều 400 và Điều 401 Bộ luật Dân sự 2015 (hợp đồng giao kết và có hiệu lực ràng buộc khi hai bên ký đủ); khoản 4 Điều 5 hợp đồng thuê và khoản 2 Điều 328 Bộ luật Dân sự 2015 (mất hoặc đền cọc chỉ áp dụng khi đã có tiền cọc).'

interface CancelContractCardProps {
  depositAgreementId: string
  onCancelled: () => void
}

/**
 * Hủy hợp đồng khi chưa có hiệu lực (chưa khóa, chưa ký hoặc chưa chuyển cọc).
 * Chưa có khoản cọc nên không bên nào chịu chế tài; căn hộ được mở lại cho thuê.
 */
export function CancelContractCard({
  depositAgreementId,
  onCancelled,
}: CancelContractCardProps): React.ReactElement {
  const [confirming, setConfirming] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const trimmed = reason.trim()

  const cancel = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await cancelMobileContractBeforeActive(depositAgreementId, trimmed)
      onCancelled()
    } catch (cause: unknown) {
      const code = readApiErrorCode(cause)
      setError(
        (code ? ERROR_MESSAGES[code] : undefined) ??
          'Không hủy được hợp đồng. Vui lòng thử lại.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="gap-2">
      <Text className="text-sm font-bold text-fg">Hủy hợp đồng</Text>
      <Text className="text-xs text-muted">{CANCEL_CONTRACT_EXPLANATION}</Text>
      <Text className="text-xs text-muted">{CANCEL_CONTRACT_LEGAL_BASIS}</Text>
      <View
        testID="cancel-vs-terminate"
        className="gap-1 rounded-lg border border-border bg-surface-muted p-3"
      >
        <Text className="text-xs text-muted">{CANCEL_VS_TERMINATE_CANCEL}</Text>
        <Text className="text-xs text-muted">
          {CANCEL_VS_TERMINATE_TERMINATE}
        </Text>
        <Text className="text-xs text-muted">{CANCEL_VS_TERMINATE_BASIS}</Text>
      </View>
      {confirming ? (
        <View className="gap-2">
          <Text
            testID="cancel-confirm-warning"
            className="rounded-lg border border-danger/40 p-3 text-xs font-bold text-danger"
          >
            {CANCEL_CONFIRM_WARNING}
          </Text>
          <Text className="text-xs font-bold text-fg">
            Lý do hủy (gửi cho bên kia)
          </Text>
          <TextInput
            accessibilityLabel="Lý do hủy hợp đồng"
            placeholder="Nhập lý do..."
            value={reason}
            onChangeText={setReason}
            multiline
            maxLength={500}
            className="min-h-16 rounded-lg border border-border p-2 text-xs text-fg"
          />
          <View className="flex-row gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              disabled={busy}
              onPress={() => setConfirming(false)}
            >
              Không hủy
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              disabled={busy || !trimmed}
              loading={busy}
              onPress={() => void cancel()}
              accessibilityLabel="Xác nhận hủy hợp đồng"
            >
              Xác nhận hủy
            </Button>
          </View>
        </View>
      ) : (
        <Button
          variant="secondary"
          onPress={() => setConfirming(true)}
          accessibilityLabel="Hủy hợp đồng"
        >
          Hủy hợp đồng
        </Button>
      )}
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
    </View>
  )
}
