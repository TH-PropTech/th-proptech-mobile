import * as React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Badge } from '@/shared/ui/badge'
import { InfoRow } from '@/shared/ui/info-row'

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

      <View className="gap-2">
        <InfoRow
          label="Mã hợp đồng"
          value="CTR-2026-0048"
          valueClassName="font-mono"
        />
        <InfoRow
          label="Địa chỉ mạng"
          value="0x71C...3a9f"
          valueClassName="font-mono text-primary"
        />
        <InfoRow
          label="Tiền thuê hàng tháng"
          value="18.000.000đ"
          valueClassName="font-mono"
        />
        <InfoRow
          label="Tiền đặt cọc cựu khóa"
          value="18.000.000đ"
          valueClassName="font-mono"
        />
        <InfoRow label="Chu kỳ đóng tiền" value="Ngày 05 hàng tháng" />
      </View>
    </View>
  )
}
