import { useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { themeColors } from '@/shared/config/theme'
import { HandoverForm } from '@/features/payments/components/HandoverForm'
import type { HandoverFormInput } from '@/features/payments/components/handover-form-state'
import {
  isMeterRegressionError,
  recordMoveOutHandover,
  type RecordMoveOutInput,
} from '../api/move-out-api'
import { HandoverDetails } from './MoveOutCards'
import type { MoveOutState } from './use-move-out'

export const METER_REGRESSION_MESSAGE =
  'Chỉ số trả nhà nhỏ hơn chỉ số nhận nhà. Vui lòng kiểm tra lại hoặc xác nhận công tơ đã được thay.'
const RECORD_FALLBACK = 'Không thể ghi biên bản trả nhà.'
const RAW_CODE = /^[A-Z][A-Z0-9_]+$/

/** Lỗi nghiệp vụ dạng mã thô (ví dụ `MOVE_OUT_HANDOVER_EXISTS`) không hiện cho người dùng. */
const readableError = (cause: unknown): string =>
  cause instanceof Error && cause.message && !RAW_CODE.test(cause.message)
    ? cause.message
    : RECORD_FALLBACK

interface LandlordMoveOutCardProps {
  contractId: string
  state: MoveOutState
  canRecord: boolean
}

/** Chủ nhà ghi biên bản trả nhà (chỉ số, ảnh công tơ) và xem biên bản đã ghi. */
export function LandlordMoveOutCard({
  contractId,
  state,
  canRecord,
}: LandlordMoveOutCardProps): React.ReactElement | null {
  const [formOpen, setFormOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pendingRegression, setPendingRegression] =
    useState<RecordMoveOutInput | null>(null)

  const send = async (input: RecordMoveOutInput): Promise<void> => {
    setBusy(true)
    setError(null)
    setPendingRegression(null)
    try {
      await recordMoveOutHandover(contractId, input)
      setFormOpen(false)
      await state.reload()
    } catch (cause: unknown) {
      if (isMeterRegressionError(cause)) {
        setPendingRegression(input)
        return
      }
      setError(readableError(cause))
    } finally {
      setBusy(false)
    }
  }

  const handleSubmit = (input: HandoverFormInput): Promise<void> =>
    send({ ...input, handedBackAt: new Date().toISOString() })

  const handleAcknowledge = (): void => {
    if (!pendingRegression) return
    void send({ ...pendingRegression, acknowledgeMeterRegression: true })
  }

  if (state.isLoading) {
    return <ActivityIndicator accessibilityLabel="Đang tải thông tin trả nhà" />
  }
  if (state.handover) return <HandoverDetails handover={state.handover} />
  if (!canRecord) return null

  return (
    <Card className="gap-3">
      <View className="flex-row items-center gap-2">
        <Ionicons name="home-outline" size={18} color={themeColors.primary} />
        <Text className="flex-1 text-sm font-bold text-fg">
          Biên bản trả nhà
        </Text>
      </View>
      <Text className="text-xs leading-5 text-muted">
        Ghi chỉ số điện, nước và chụp ảnh công tơ khi nhận lại nhà. Khách thuê
        sẽ xem và xác nhận biên bản.
      </Text>
      {state.error ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {state.error}
        </Text>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {error}
        </Text>
      ) : null}
      {pendingRegression ? (
        <View className="gap-2">
          <Text accessibilityRole="alert" className="text-xs text-warning">
            {METER_REGRESSION_MESSAGE}
          </Text>
          <Button disabled={busy} loading={busy} onPress={handleAcknowledge}>
            Công tơ đã được thay, vẫn ghi biên bản
          </Button>
        </View>
      ) : null}
      {formOpen ? (
        <HandoverForm
          busy={busy}
          submitLabel="Ghi biên bản trả nhà"
          onSubmit={handleSubmit}
        />
      ) : (
        <Button onPress={() => setFormOpen(true)}>Ghi biên bản trả nhà</Button>
      )}
    </Card>
  )
}
