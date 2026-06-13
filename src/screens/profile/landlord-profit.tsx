import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Badge } from '@/shared/ui/badge'

export function LandlordProfit(): React.ReactElement {
  const profitItems = [
    { label: 'Thu nhập thuê tháng', amount: 18000000, type: 'income' },
    { label: 'Phí quản lý tòa nhà', amount: -450000, type: 'expense' },
    { label: 'Chi phí bảo trì sửa chữa', amount: -250000, type: 'expense' },
    {
      label: 'Phí nền tảng TH-PropTech (2%)',
      amount: -360000,
      type: 'expense',
    },
  ]

  const totalIncome = profitItems.reduce(
    (acc, item) => (item.type === 'income' ? acc + item.amount : acc),
    0
  )
  const totalExpense = profitItems.reduce(
    (acc, item) =>
      item.type === 'expense' ? acc + Math.abs(item.amount) : acc,
    0
  )
  const netProfit = totalIncome - totalExpense
  const marginPercent = ((netProfit / totalIncome) * 100).toFixed(1)

  return (
    <View className="bg-white border border-border rounded-2xl p-4 text-left gap-3.5">
      <View className="flex-row items-center justify-between border-b border-border/50 pb-2">
        <View className="flex-row items-center gap-2">
          <Ionicons name="analytics" size={16} color="#C65A3A" />
          <Text className="font-display text-xs font-bold text-fg">
            Phân tích lợi nhuận ròng hàng tháng
          </Text>
        </View>
        <Badge
          variant="primary"
          className="bg-secondary-soft text-secondary border-secondary/15"
        >
          Tỷ suất: {marginPercent}%
        </Badge>
      </View>

      <View className="gap-2 text-xs">
        {profitItems.map((item, idx) => (
          <View
            key={idx}
            className="flex-row justify-between items-center border-b border-border/30 pb-2 last:border-0 last:pb-0"
          >
            <View className="flex-row items-center gap-1.5">
              <Ionicons
                name={item.type === 'income' ? 'arrow-up' : 'arrow-down'}
                size={12}
                color={item.type === 'income' ? '#6B8E4E' : '#C65A3A'}
              />
              <Text className="text-muted font-medium">{item.label}</Text>
            </View>
            <Text
              className={`font-mono font-bold ${
                item.type === 'income' ? 'text-success' : 'text-danger'
              }`}
            >
              {item.amount > 0 ? '+' : ''}
              {item.amount.toLocaleString()}đ
            </Text>
          </View>
        ))}
      </View>

      <View className="bg-primary-soft/10 border border-primary/15 rounded-xl p-3.5 flex-row justify-between items-center mt-1">
        <View className="gap-0.5">
          <Text className="text-[10px] text-muted font-medium">
            Lợi nhuận ròng thực nhận
          </Text>
          <Text className="text-sm font-bold text-primary font-mono">
            {netProfit.toLocaleString()}đ
          </Text>
        </View>
        <View className="items-end gap-0.5">
          <Text className="text-[10px] text-muted font-medium">
            Xu hướng tháng
          </Text>
          <View className="flex-row items-center gap-0.5">
            <Ionicons name="trending-up" size={12} color="#6B8E4E" />
            <Text className="text-success font-bold text-xs font-mono">
              +4.2%
            </Text>
          </View>
        </View>
      </View>
    </View>
  )
}
