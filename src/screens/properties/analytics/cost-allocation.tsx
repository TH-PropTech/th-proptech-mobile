import { Text, View, Pressable } from 'react-native'
import Svg, { Line, Circle } from 'react-native-svg'
import { formatCurrency } from '@/shared/lib/format'
import type { AnalyticsSectionProps } from './types'

export function CostAllocation({
  property,
  onExplain,
}: AnalyticsSectionProps): React.ReactElement {
  const price = (property.priceMonthly || 18) * 1000000
  const bookingDeposit = price
  const escrowDeposit = price * 2
  const firstMonthRent = price
  const totalInitial = bookingDeposit + escrowDeposit + firstMonthRent

  const handleExplain = (): void => {
    onExplain({
      title: 'Cơ chế ký quỹ chi phí ban đầu (Escrow Logic)',
      description:
        'Khoản tiền ký quỹ và đặt cọc được đảm bảo an toàn bằng Smart Contract tự động.',
      steps: [
        'Cọc giữ chỗ (25%): Chuyển vào Smart Contract để khóa căn hộ.',
        'Ký quỹ (50%): Khóa ký quỹ tại Techcombank, tự động hoàn trả khi thanh lý.',
        'Tiền thuê tháng đầu (25%): Giải ngân khi ký biên bản nhận bàn giao.',
      ],
    })
  }

  const items = [
    {
      label: 'Đặt cọc giữ chỗ (Booking)',
      color: 'bg-warning',
      value: bookingDeposit,
    },
    {
      label: 'Cọc ký quỹ Smart Contract (Escrow)',
      color: 'bg-primary',
      value: escrowDeposit,
    },
    {
      label: 'Tiền thuê căn hộ tháng đầu',
      color: 'bg-success',
      value: firstMonthRent,
    },
  ]

  return (
    <View className="bg-white border border-border rounded-3xl p-5 gap-3">
      <View className="flex-row items-center justify-between w-full">
        <View className="flex-row items-center gap-2">
          <View className="h-2.5 w-2.5 rounded-full bg-primary" />
          <Text className="font-display font-extrabold text-base text-fg">
            Phân bổ chi phí nhận nhà
          </Text>
        </View>
        <Pressable onPress={handleExplain} className="p-1 active:opacity-60">
          <Svg height="20" width="20" viewBox="0 0 24 24">
            <Circle
              cx="12"
              cy="12"
              r="9"
              stroke="#8E7A6E"
              strokeWidth="2"
              fill="none"
            />
            <Circle cx="12" cy="8" r="1.2" fill="#8E7A6E" />
            <Line
              x1="12"
              y1="11.5"
              x2="12"
              y2="16.5"
              stroke="#8E7A6E"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </Svg>
        </Pressable>
      </View>

      <View className="border border-border rounded-2xl p-4 bg-surface-muted/20 gap-4 shadow-sm">
        <View className="h-4.5 w-full rounded-full border border-border bg-white overflow-hidden flex-row shadow-inner">
          <View style={{ width: '25%' }} className="h-full bg-warning" />
          <View style={{ width: '50%' }} className="h-full bg-primary" />
          <View style={{ width: '25%' }} className="h-full bg-success" />
        </View>

        <View className="gap-2.5 mt-1">
          {items.map((item, idx) => (
            <View key={idx} className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2 flex-1">
                <View className={`h-3 w-3 rounded-full ${item.color}`} />
                <Text className="font-body text-xs text-fg font-bold leading-5">
                  {item.label}
                </Text>
              </View>
              <Text className="font-mono text-xs text-muted-foreground font-semibold">
                {formatCurrency(item.value)}
              </Text>
            </View>
          ))}
        </View>

        <View className="border-t border-border/60 pt-3.5 mt-1.5 flex-row justify-between items-center">
          <Text className="font-body text-xs text-muted-foreground font-extrabold uppercase">
            Tổng thanh toán ban đầu:
          </Text>
          <Text className="font-display font-extrabold text-base text-primary">
            {formatCurrency(totalInitial)}
          </Text>
        </View>
      </View>
    </View>
  )
}
