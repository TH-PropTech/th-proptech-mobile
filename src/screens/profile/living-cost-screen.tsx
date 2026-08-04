import React, { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CostCalculatorSheet } from '@/features/living-cost/components/CostCalculatorSheet'
import { themeColors } from '@/shared/config/theme'

export function LivingCostScreen(): React.ReactElement {
  const [calculatorVisible, setCalculatorVisible] = useState(false)

  return (
    <View className="flex-1 bg-bg">
      <View className="border-b border-border bg-surface px-4 py-3.5">
        <Text className="text-base font-bold text-fg">Chi phí sinh hoạt</Text>
      </View>
      <View className="flex-1 items-center justify-center p-8">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft">
          <Ionicons
            name="calculator-outline"
            size={28}
            color={themeColors.primary}
          />
        </View>
        <Text className="mt-4 text-center text-base font-bold text-fg">
          Kiểm tra tổng chi phí trước khi thuê
        </Text>
        <Text className="mt-2 text-center text-xs leading-5 text-muted">
          Tính tiền thuê, điện, nước, dịch vụ và so sánh với ngân sách hàng
          tháng của bạn.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setCalculatorVisible(true)}
          className="mt-5 flex-row items-center gap-2 rounded-xl bg-primary px-5 py-3 active:opacity-90"
        >
          <Ionicons name="calculator" size={18} color="white" />
          <Text className="text-xs font-bold text-white">Bắt đầu ước tính</Text>
        </Pressable>
      </View>
      <CostCalculatorSheet
        visible={calculatorVisible}
        onClose={() => setCalculatorVisible(false)}
      />
    </View>
  )
}
