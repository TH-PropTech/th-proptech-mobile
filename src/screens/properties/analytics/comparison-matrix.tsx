import React from 'react'
import { Text, View, Pressable } from 'react-native'
import Svg, { Line, Circle } from 'react-native-svg'
import { properties } from '../../../data/properties'
import { formatCurrency } from '@/shared/lib/format'
import type { AnalyticsSectionProps } from './types'

export function ComparisonMatrix({
  property,
  onExplain,
}: AnalyticsSectionProps): React.ReactElement {
  const price = (property.priceMonthly || 18) * 1000000
  const compareOptions = React.useMemo(
    () => properties.filter(a => a.id !== property.id),
    [property.id]
  )
  const [compareIndex, setCompareIndex] = React.useState<number>(0)
  const compareApt = compareOptions[compareIndex] || compareOptions[0]

  const cycleCompare = (): void => {
    setCompareIndex(prev => (prev + 1) % compareOptions.length)
  }

  const handleExplain = (): void => {
    onExplain({
      title: 'Nguyên lý so sánh đối chiếu căn hộ',
      description:
        'Bảng so sánh tự động làm nổi bật thuộc tính vượt trội giúp bạn đánh giá nhanh.',
      steps: [
        'Giá thuê: Căn nào rẻ hơn được nổi bật xanh lá.',
        'Diện tích & Phòng ngủ: Căn rộng hơn / nhiều phòng hơn thắng.',
        'Độ tin cậy Blockchain: Điểm xác thực cao hơn được ưu tiên.',
        'Hiệu suất năng lượng: Nhãn tốt hơn (A > B) được ưu tiên.',
      ],
    })
  }

  const rows = compareApt
    ? [
        {
          label: 'Giá thuê',
          v1: formatCurrency(price),
          v2: formatCurrency((compareApt.priceMonthly || 12) * 1e6),
          better:
            (property.priceMonthly || 18) < (compareApt.priceMonthly || 12)
              ? 1
              : 2,
        },
        {
          label: 'Diện tích',
          v1: `${property.area} m²`,
          v2: `${compareApt.area} m²`,
          better: property.area > compareApt.area ? 1 : 2,
        },
        {
          label: 'Phòng ngủ',
          v1: `${property.bedrooms} PN`,
          v2: `${compareApt.bedrooms} PN`,
          better: property.bedrooms >= compareApt.bedrooms ? 1 : 2,
        },
        {
          label: 'Blockchain',
          v1: '98% Score',
          v2: compareApt.verified ? '96% Score' : 'Chưa xác thực',
          better: 1,
        },
        {
          label: 'Năng lượng',
          v1: 'Mức A',
          v2: compareApt.verified ? 'Mức A' : 'Mức B',
          better: 1,
        },
        {
          label: 'Dự án',
          v1: property.projectName || 'N/A',
          v2: compareApt.projectName || 'N/A',
          better: 0,
        },
      ]
    : []

  return (
    <View className="bg-white border border-border rounded-3xl p-5 gap-3">
      <View className="flex-row items-center justify-between w-full">
        <View className="flex-row items-center gap-2">
          <View className="h-2.5 w-2.5 rounded-full bg-primary" />
          <Text className="font-display font-extrabold text-base text-fg">
            So sánh nhanh căn hộ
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

      <View className="border border-border rounded-2xl p-4 bg-surface-muted/20 gap-4">
        <View className="flex-row items-center justify-between border-b border-border/40 pb-3">
          <Text className="font-body text-xs text-muted-foreground font-extrabold uppercase">
            Đối chiếu với:
          </Text>
          <Pressable
            onPress={cycleCompare}
            className="flex-row items-center border border-border rounded-xl bg-white px-4 py-2 shadow-sm active:opacity-85"
          >
            <Text
              className="font-bold text-xs text-primary max-w-[140px]"
              numberOfLines={1}
            >
              {compareApt?.title || 'Studio Masteri'}
            </Text>
            <Text className="font-bold text-[10px] text-muted-foreground ml-2">
              Trượt &gt;
            </Text>
          </Pressable>
        </View>

        {compareApt && (
          <View className="border border-border rounded-2xl overflow-hidden bg-white shadow-sm">
            <View className="flex-row bg-surface-muted/40 border-b border-border p-3">
              <Text className="flex-1 font-bold text-xs text-fg text-center">
                Tiêu chí
              </Text>
              <Text className="flex-1 font-extrabold text-xs text-primary text-center">
                Căn này
              </Text>
              <Text className="flex-1 font-extrabold text-xs text-muted-foreground text-center">
                Đối chiếu
              </Text>
            </View>

            {rows.map((row, idx) => (
              <View
                key={idx}
                className="flex-row border-b border-border p-3 items-center"
              >
                <Text className="flex-1 font-bold text-xs text-fg-muted text-left">
                  {row.label}
                </Text>
                <View
                  className={`flex-1 rounded-xl p-1.5 items-center ${row.better === 1 ? 'bg-success-soft' : ''}`}
                >
                  <Text
                    className={`font-body text-xs text-center ${row.better === 1 ? 'text-success font-extrabold' : 'text-fg font-semibold'}`}
                  >
                    {row.v1}
                  </Text>
                </View>
                <View
                  className={`flex-1 rounded-xl p-1.5 items-center ${row.better === 2 ? 'bg-success-soft' : ''}`}
                >
                  <Text
                    className={`font-body text-xs text-center ${row.better === 2 ? 'text-success font-extrabold' : 'text-fg font-semibold'}`}
                  >
                    {row.v2}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  )
}
