import * as React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Badge } from '@/shared/ui/badge'

export function LandlordContractSummary(): React.ReactElement {
  return (
    <View className="bg-white border border-border rounded-2xl p-4 text-left gap-3">
      <View className="flex-row items-center justify-between border-b border-border/50 pb-2">
        <View className="flex-row items-center gap-2">
          <Ionicons name="document-text" size={16} color="#C65A3A" />
          <Text className="font-display text-xs font-bold text-fg">
            Tóm tắt Smart Contract
          </Text>
        </View>
        <Badge
          variant="success"
          className="bg-success-soft text-success border-success/15"
        >
          Verified
        </Badge>
      </View>

      <View className="gap-2 text-xs">
        <View className="flex-row justify-between items-center">
          <Text className="text-muted font-medium">Mã hợp đồng</Text>
          <Text className="font-mono text-fg font-bold">CTR-2026-0048</Text>
        </View>
        <View className="flex-row justify-between items-center">
          <Text className="text-muted font-medium">Địa chỉ mạng</Text>
          <Text className="font-mono text-primary font-bold">0x71C...3a9f</Text>
        </View>
        <View className="flex-row justify-between items-center">
          <Text className="text-muted font-medium">Tiền thuê hàng tháng</Text>
          <Text className="font-mono font-bold text-fg">18.000.000đ</Text>
        </View>
        <View className="flex-row justify-between items-center">
          <Text className="text-muted font-medium">Tiền đặt cọc cựu khóa</Text>
          <Text className="font-mono font-bold text-fg">18.000.000đ</Text>
        </View>
        <View className="flex-row justify-between items-center">
          <Text className="text-muted font-medium">Chu kỳ đóng tiền</Text>
          <Text className="font-bold text-fg">Ngày 05 hàng tháng</Text>
        </View>
      </View>
    </View>
  )
}
