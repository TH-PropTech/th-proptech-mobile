import * as React from 'react'
import { View, Text } from 'react-native'
import type { RecommendationContribution } from '@/domain/types'

interface ContributionBarsProps {
  contributions: RecommendationContribution
}

export function ContributionBars({
  contributions,
}: ContributionBarsProps): React.ReactElement {
  const pillars = [
    {
      key: 'finance',
      label: 'Tài chính',
      value: contributions.finance,
      color: 'bg-[#9F3F2A]',
    },
    {
      key: 'location',
      label: 'Vị trí',
      value: contributions.location,
      color: 'bg-[#E9A23B]',
    },
    {
      key: 'demographics',
      label: 'Đối tượng',
      value: contributions.demographics,
      color: 'bg-[#6B8E4E]',
    },
    {
      key: 'amenities',
      label: 'Tiện ích',
      value: contributions.amenities,
      color: 'bg-[#A49389]',
    },
  ]

  return (
    <View className="gap-2.5">
      <Text className="text-[10px] font-bold uppercase tracking-wider text-muted">
        Phân tích trọng số
      </Text>
      <View className="gap-2">
        {pillars.map(pillar => (
          <View key={pillar.key} className="gap-1">
            <View className="flex-row justify-between items-center">
              <Text className="font-semibold text-[10px] text-fg">
                {pillar.label}
              </Text>
              <Text className="font-mono text-[9px] text-muted">
                {Math.round(pillar.value * 100)}%
              </Text>
            </View>
            <View className="h-1.5 w-full bg-border rounded-full overflow-hidden">
              <View
                className={`h-full rounded-full ${pillar.color}`}
                style={{
                  width: `${Math.max(2, Math.min(100, pillar.value * 100))}%`,
                }}
              />
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}
