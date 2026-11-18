import { useState } from 'react'
import { Text, View } from 'react-native'
import { Button } from '@/shared/ui/button'
import { completeMobileContract } from '../api/contracts-api'
import { readApiErrorCode } from './use-contract-termination'

const ERROR_MESSAGES: Record<string, string> = {
  CONTRACT_COMPLETE_LANDLORD_ONLY: 'Chỉ chủ nhà mới kết thúc được hợp đồng.',
  CONTRACT_COMPLETE_REQUIRES_ACTIVE:
    'Chỉ hợp đồng đang hiệu lực mới kết thúc được.',
  CONTRACT_COMPLETE_MOVE_OUT_PENDING: 'Biên bản trả nhà chưa hoàn tất.',
  CONTRACT_COMPLETE_DEPOSIT_PENDING: 'Chưa hoàn cọc xong.',
}

interface CompleteContractCardProps {
  contractId: string
  /** Chỉ chủ nhà thấy nút; khách thuê chỉ thấy dòng chờ. */
  isLandlord: boolean
  onCompleted: () => void
}

/** Bước cuối khi đã trả nhà và hoàn cọc xong: kết thúc hợp đồng và mở lại căn hộ. */
export function CompleteContractCard({
  contractId,
  isLandlord,
  onCompleted,
}: CompleteContractCardProps): React.ReactElement {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const complete = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await completeMobileContract(contractId)
      onCompleted()
    } catch (cause: unknown) {
      const code = readApiErrorCode(cause)
      setError(
        (code ? ERROR_MESSAGES[code] : undefined) ??
          'Không kết thúc được hợp đồng. Vui lòng thử lại.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="gap-2">
      <Text className="text-sm font-bold text-fg">Kết thúc hợp đồng</Text>
      <Text className="text-xs text-muted">
        Đã bàn giao trả nhà và hoàn cọc xong.{' '}
        {isLandlord
          ? 'Bấm kết thúc để hoàn thành hợp đồng và mở lại căn hộ cho thuê.'
          : 'Chờ chủ nhà kết thúc hợp đồng.'}
      </Text>
      {isLandlord ? (
        <Button
          disabled={busy}
          loading={busy}
          onPress={() => void complete()}
          accessibilityLabel="Kết thúc hợp đồng"
        >
          Kết thúc hợp đồng
        </Button>
      ) : null}
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
    </View>
  )
}
