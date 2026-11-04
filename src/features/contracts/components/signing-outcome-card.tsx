import { Ionicons } from '@expo/vector-icons'
import { Pressable, Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'

export type SigningOutcome =
  | { status: 'success' }
  /** `unknown`: the request was cut off, so the signature may already be recorded. */
  | { status: 'failure'; reason: string; unknown: boolean }

export interface SigningOutcomeCardProps {
  outcome: SigningOutcome
  /** Closes the sheet and reloads the contract. */
  onDone: () => void
  /** Back to the signing form (not offered when the result is unknown). */
  onRetry: () => void
}

/** The result every signing method ends in, so the signer never has to guess. */
export function SigningOutcomeCard({
  outcome,
  onDone,
  onRetry,
}: SigningOutcomeCardProps): React.ReactElement {
  if (outcome.status === 'success') {
    return (
      <View
        accessibilityRole="summary"
        accessibilityLabel="Ký hợp đồng thành công"
        className="items-center gap-3 rounded-2xl border border-success/40 bg-surface p-5"
      >
        <Ionicons
          name="checkmark-circle"
          size={44}
          color={themeColors.success}
        />
        <Text className="text-base font-bold text-fg">
          Ký hợp đồng thành công!
        </Text>
        <Text className="text-center text-xs text-muted">
          Chữ ký của bạn đã được ghi nhận. Đóng để xem trạng thái hợp đồng.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hoàn tất"
          onPress={onDone}
          className="w-full rounded-xl bg-primary p-3"
        >
          <Text className="text-center text-xs font-bold text-primary-foreground">
            Hoàn tất
          </Text>
        </Pressable>
      </View>
    )
  }

  const { reason, unknown } = outcome
  return (
    <View
      accessibilityRole="alert"
      className={`items-center gap-3 rounded-2xl border bg-surface p-5 ${
        unknown ? 'border-warning/40' : 'border-danger/40'
      }`}
    >
      <Ionicons
        name={unknown ? 'help-circle' : 'close-circle'}
        size={44}
        color={unknown ? themeColors.muted : themeColors.danger}
      />
      <Text className="text-base font-bold text-fg">
        {unknown ? 'Chưa rõ kết quả ký' : 'Ký hợp đồng chưa thành công'}
      </Text>
      <Text className="text-center text-xs text-muted">{reason}</Text>
      {unknown ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kiểm tra lại hợp đồng"
          onPress={onDone}
          className="w-full rounded-xl bg-primary p-3"
        >
          <Text className="text-center text-xs font-bold text-primary-foreground">
            Kiểm tra lại hợp đồng
          </Text>
        </Pressable>
      ) : (
        <View className="w-full gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thử ký lại"
            onPress={onRetry}
            className="rounded-xl bg-primary p-3"
          >
            <Text className="text-center text-xs font-bold text-primary-foreground">
              Thử lại
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đóng kết quả ký"
            onPress={onDone}
            className="rounded-xl border border-border p-3"
          >
            <Text className="text-center text-xs font-bold text-fg">Đóng</Text>
          </Pressable>
        </View>
      )}
    </View>
  )
}
