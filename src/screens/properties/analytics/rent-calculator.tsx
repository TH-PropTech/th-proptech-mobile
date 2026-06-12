import React from 'react'
import { Text, View, Pressable } from 'react-native'
import Svg, { Line, Circle } from 'react-native-svg'
import type { AnalyticsSectionProps } from './types'

export function RentCalculator({
  property,
  onExplain,
}: AnalyticsSectionProps): React.ReactElement {
  const price = (property.priceMonthly || 18) * 1000000
  const [income, setIncome] = React.useState<number>(50)
  const rentRatio = Math.round((price / (income * 1000000)) * 100)

  let safetyText = 'An toàn tài chính - Mức chi trả rất an toàn cho thu nhập.'
  let safetyColor = 'text-success bg-success-soft border-success/20'
  let safetyBarColor = 'bg-success'

  if (rentRatio > 30 && rentRatio <= 45) {
    safetyText = 'Cần cân nhắc - Bạn nên cân đối chi tiêu sinh hoạt khác.'
    safetyColor = 'text-warning bg-warning/10 border-warning/30'
    safetyBarColor = 'bg-warning'
  } else if (rentRatio > 45) {
    safetyText = 'Rủi ro cao - Tiền thuê chiếm tỷ trọng quá lớn trong thu nhập.'
    safetyColor = 'text-danger bg-danger/10 border-danger/30'
    safetyBarColor = 'bg-danger'
  }

  const handleExplain = (): void => {
    onExplain({
      title: 'Quy tắc đánh giá khả năng chi trả (30% Rule)',
      description:
        'Bạn nên dành tối đa 30% tổng thu nhập cho chi phí thuê nhà.',
      formula: 'Tỷ lệ (%) = (Giá thuê / Thu nhập) * 100%',
      steps: [
        'An toàn (≤30%): Rất tốt cho sức khỏe tài chính dài hạn.',
        'Cần cân nhắc (31-45%): Cần thắt chặt chi tiêu không cần thiết.',
        'Rủi ro cao (>45%): Dễ gặp căng thẳng tài chính nếu mất nguồn thu.',
      ],
    })
  }

  return (
    <View className="bg-white border border-border rounded-3xl p-5 gap-3">
      <View className="flex-row items-center justify-between w-full">
        <View className="flex-row items-center gap-2">
          <View className="h-2.5 w-2.5 rounded-full bg-primary" />
          <Text className="font-display font-extrabold text-base text-fg">
            Khả năng chi trả tài chính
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
      <Text className="font-body text-xs text-muted-foreground font-semibold leading-5">
        Điều chỉnh mức thu nhập để kiểm tra độ an toàn ngân sách cho căn hộ này.
      </Text>

      <View className="border border-border rounded-2xl p-4 bg-surface-muted/20 gap-4">
        <View className="flex-row items-center justify-between border-b border-border/40 pb-3">
          <Text className="font-body text-sm text-fg font-bold">
            Thu nhập của bạn:
          </Text>
          <View className="flex-row items-center border border-border rounded-xl bg-white overflow-hidden shadow-sm">
            <Pressable
              onPress={() => setIncome(p => Math.max(10, p - 5))}
              className="px-4 py-2.5 bg-surface-muted active:opacity-60 border-r border-border"
            >
              <Text className="font-display font-extrabold text-sm text-fg">
                -
              </Text>
            </Pressable>
            <View className="px-5 py-2.5 min-w-[80px] items-center">
              <Text className="font-display font-extrabold text-sm text-primary">
                {income} Tr
              </Text>
            </View>
            <Pressable
              onPress={() => setIncome(p => Math.min(150, p + 5))}
              className="px-4 py-2.5 bg-surface-muted active:opacity-60 border-l border-border"
            >
              <Text className="font-display font-extrabold text-sm text-fg">
                +
              </Text>
            </Pressable>
          </View>
        </View>

        <View className="gap-2 pt-1">
          <View className="flex-row justify-between items-center">
            <Text className="font-bold text-muted-foreground">
              Tỷ lệ tiền thuê / Thu nhập:
            </Text>
            <Text className="text-fg font-bold font-mono text-sm">
              {rentRatio}%
            </Text>
          </View>
          <View className="h-3.5 w-full bg-white border border-border rounded-full overflow-hidden flex-row relative shadow-inner">
            <View
              style={{ width: '30%' }}
              className="h-full bg-success/20 border-r border-border/10"
            />
            <View
              style={{ width: '15%' }}
              className="h-full bg-warning/20 border-r border-border/10"
            />
            <View style={{ width: '55%' }} className="h-full bg-danger/20" />
            <View
              style={{ left: `${Math.min(rentRatio, 100)}%` }}
              className={`absolute top-0 bottom-0 w-2 -ml-1 ${safetyBarColor}`}
            />
          </View>
          <View className="flex-row justify-between pt-0.5">
            <Text className="text-[9px] font-extrabold text-muted-foreground">
              AN TOÀN (≤30%)
            </Text>
            <Text className="text-[9px] font-extrabold text-muted-foreground">
              CÂN NHẮC
            </Text>
            <Text className="text-[9px] font-extrabold text-muted-foreground">
              RỦI RO (&gt;45%)
            </Text>
          </View>
        </View>

        <View className={`p-4 border rounded-xl shadow-sm ${safetyColor}`}>
          <Text className="font-body text-xs font-bold text-center leading-5">
            {safetyText}
          </Text>
        </View>
      </View>
    </View>
  )
}
