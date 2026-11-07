import { Ionicons } from '@expo/vector-icons'
import { Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import {
  getRentalExecutionStrategyLabel,
  type MobileRentalExecutionPolicyRef,
} from '../api/rental-application-api'

export function ExecutionPolicySummary({
  policy,
}: {
  policy: MobileRentalExecutionPolicyRef | null
}): React.ReactElement {
  return (
    <View
      accessibilityLabel="Tóm tắt thứ tự ký và đặt cọc, chỉ đọc"
      className="rounded-xl border border-primary/30 bg-primary-soft p-3 gap-1"
    >
      <View className="flex-row items-center gap-2">
        <Ionicons
          name="shield-checkmark-outline"
          size={17}
          color={themeColors.primary}
        />
        <Text className="flex-1 text-sm font-bold text-fg">
          Thứ tự ký và đặt cọc
        </Text>
      </View>
      <Text className="text-xs text-muted">
        {policy
          ? `${getRentalExecutionStrategyLabel(policy.strategy)} · phiên bản ${policy.version}`
          : 'Theo cấu hình đã công bố của gói thuê'}
      </Text>
    </View>
  )
}
