import React from 'react'
import { Pressable, Text, View } from 'react-native'
import type { PropertyDetail } from '@/domain/types'
import {
  getActivePackages,
  resolveInitialCost,
  type CostSegment,
} from '@/features/properties/initial-cost'
import { formatCurrency } from '@/shared/lib/format'

const SEGMENT_COLOR: Record<CostSegment['key'], string> = {
  holding: 'bg-warning',
  security: 'bg-primary',
  deposit: 'bg-primary',
  prepaid: 'bg-success',
}

interface InitialCostCardProps {
  property: Pick<PropertyDetail, 'rentalPackages' | 'priceMonthly'>
}

export function InitialCostCard({
  property,
}: InitialCostCardProps): React.ReactElement | null {
  const packages = getActivePackages(property)
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const selected =
    packages.find(pkg => pkg.packageId === selectedId) ?? packages[0] ?? null
  const cost = resolveInitialCost(property, selected)
  if (!cost || cost.total <= 0) return null

  return (
    <View className="gap-3">
      <Text className="font-display font-bold text-base text-fg">
        Tiền cần chuẩn bị khi thuê
      </Text>
      <View className="bg-surface border border-border rounded-2xl p-4 gap-3">
        <Text className="font-body text-xs text-muted">
          {cost.estimated
            ? 'Ước tính từ giá niêm yết vì tin chưa có gói thuê.'
            : 'Theo gói thuê đã chọn. Khoản cọc được hoàn lại khi kết thúc hợp đồng theo điều khoản.'}
        </Text>

        {packages.length > 1 && (
          <View className="flex-row flex-wrap gap-2">
            {packages.map(pkg => {
              const active = pkg.packageId === selected?.packageId
              return (
                <Pressable
                  key={pkg.packageId}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  onPress={() => setSelectedId(pkg.packageId)}
                  className={`rounded-full border px-3 py-1.5 ${
                    active
                      ? 'border-primary bg-primary'
                      : 'border-border bg-surface'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${active ? 'text-white' : 'text-fg'}`}
                  >
                    {pkg.durationMonths} tháng
                  </Text>
                </Pressable>
              )
            })}
          </View>
        )}

        <View className="gap-2">
          {cost.segments.map(segment => (
            <View
              key={segment.key}
              className="flex-row items-center justify-between gap-3"
            >
              <View className="flex-row items-center gap-2 flex-1">
                <View
                  className={`h-2.5 w-2.5 rounded-full ${SEGMENT_COLOR[segment.key]}`}
                />
                <Text className="font-body text-xs text-fg-muted flex-1">
                  {segment.label}
                </Text>
              </View>
              <Text className="font-mono text-xs font-bold text-fg">
                {formatCurrency(segment.amount)}
              </Text>
            </View>
          ))}
        </View>

        <View className="flex-row items-center justify-between border-t border-border pt-3">
          <Text className="font-body text-xs font-bold text-muted uppercase">
            Tổng cần chuẩn bị
          </Text>
          <Text className="font-display text-lg font-extrabold text-primary">
            {formatCurrency(cost.total)}
          </Text>
        </View>
      </View>
    </View>
  )
}
