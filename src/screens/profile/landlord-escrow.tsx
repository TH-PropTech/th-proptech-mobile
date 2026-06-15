import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Badge } from '@/shared/ui/badge'

export function LandlordEscrow(): React.ReactElement {
  const escrowItems = [
    { propertyName: 'Căn hộ #102', amount: 18000000, status: 'locked' },
    { propertyName: 'Studio #204', amount: 12000000, status: 'pending' },
  ]

  const totalLocked = escrowItems.reduce(
    (acc, item) => (item.status === 'locked' ? acc + item.amount : acc),
    0
  )
  const totalPending = escrowItems.reduce(
    (acc, item) => (item.status === 'pending' ? acc + item.amount : acc),
    0
  )

  return (
    <View className="bg-white border border-border rounded-2xl p-4 text-left gap-3.5">
      <View className="flex-row items-center justify-between border-b border-border/50 pb-2">
        <View className="flex-row items-center gap-2">
          <Ionicons name="shield-checkmark" size={16} color="#C65A3A" />
          <Text className="font-display text-xs font-bold text-fg">
            Tổng hợp tiền ký quỹ (Bảo chứng qua ngân hàng Techcombank)
          </Text>
        </View>
        <Badge
          variant="success"
          className="bg-success-soft text-success border-success/15"
        >
          Ngân hàng
        </Badge>
      </View>

      <View className="flex-row gap-3 bg-surface-muted/20 rounded-xl p-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-[10px] text-muted font-semibold">
            Đang khóa (Locked)
          </Text>
          <Text className="text-sm font-bold text-success font-mono">
            {totalLocked.toLocaleString()}đ
          </Text>
        </View>
        <View className="flex-1 gap-0.5 border-l border-border/60 pl-3">
          <Text className="text-[10px] text-muted font-semibold">
            Chờ giải tỏa (Pending)
          </Text>
          <Text className="text-sm font-bold text-warning font-mono">
            {totalPending.toLocaleString()}đ
          </Text>
        </View>
      </View>

      <View className="gap-2.5">
        {escrowItems.map((item, idx) => (
          <View
            key={idx}
            className="flex-row justify-between items-center border-b border-border/30 pb-2 last:border-0 last:pb-0 text-xs"
          >
            <Text className="font-semibold text-fg">{item.propertyName}</Text>
            <View className="flex-row items-center gap-2">
              <Text className="font-mono font-bold text-fg">
                {item.amount.toLocaleString()}đ
              </Text>
              <Badge
                variant={item.status === 'locked' ? 'success' : 'warning'}
                className={`py-0.5 text-[9px] ${
                  item.status === 'locked'
                    ? 'bg-success-soft text-success border-success/15'
                    : 'bg-warning-soft text-warning border-warning/15'
                }`}
              >
                {item.status === 'locked' ? 'Đang khóa' : 'Chờ cọc'}
              </Badge>
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}
