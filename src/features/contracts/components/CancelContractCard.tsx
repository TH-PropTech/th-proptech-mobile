import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { Button } from '@/shared/ui/button'
import { cancelMobileContractBeforeActive } from '../api/contracts-api'
import { readApiErrorCode } from './use-contract-termination'

const ERROR_MESSAGES: Record<string, string> = {
  DEPOSIT_CANCELLATION_NOT_ALLOWED:
    'Tiền cọc đã được ghi nhận: hợp đồng đã có hiệu lực, chỉ chấm dứt được.',
  DEPOSIT_ACCESS_DENIED: 'Bạn không phải một bên của hợp đồng này.',
  DEPOSIT_PAYMENT_IN_PROGRESS:
    'Khách đang thanh toán tiền cọc. Vui lòng thử lại sau ít phút.',
}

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
      <Text className="text-xs text-muted">
        Hợp đồng chưa có hiệu lực vì tiền cọc chưa được ghi nhận. Mỗi bên có thể
        hủy; căn hộ được mở lại cho thuê và không bên nào chịu chế tài cọc.
      </Text>
      {confirming ? (
        <View className="gap-2">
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
