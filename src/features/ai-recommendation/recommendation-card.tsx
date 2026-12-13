import * as React from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { PersonalRecommendationItem } from '@/domain/types'
import { MatchBadge } from './match-badge'

interface RecommendationCardProps {
  item: PersonalRecommendationItem
  onOpenDetail: () => void
}

const formatVnd = (num: number): string =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num)

/** Card căn hộ gợi ý: ảnh, khu vực, giá và tối đa 2 lý do ngắn. */
export function RecommendationCard({
  item,
  onOpenDetail,
}: RecommendationCardProps): React.ReactElement {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Xem chi tiết ${item.name}`}
      onPress={onOpenDetail}
      className="overflow-hidden rounded-3xl border border-[#E3D8D0] bg-white active:opacity-90"
    >
      <View className="h-40 w-full bg-[#FAF7F2]">
        {item.image_url ? (
          <Image
            source={{ uri: item.image_url }}
            className="h-full w-full"
            resizeMode="cover"
          />
        ) : (
          <View className="h-full w-full items-center justify-center p-4">
            <Text
              numberOfLines={2}
              className="text-center font-display text-base font-bold text-[#8A7968]"
            >
              {item.name}
            </Text>
          </View>
        )}
        <View className="absolute left-3 top-3">
          <MatchBadge />
        </View>
      </View>

      <View className="gap-2 p-4">
        <Text
          numberOfLines={1}
          className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#9F3F2A]"
        >
          {item.district} • {item.rooms} PN
        </Text>
        <Text
          numberOfLines={1}
          className="font-display text-base font-bold text-fg"
        >
          {item.name}
        </Text>
        {item.reasons.length > 0 ? (
          <View className="flex-row flex-wrap gap-1.5">
            {item.reasons.slice(0, 2).map(reason => (
              <View
                key={reason}
                className="flex-row items-center gap-1 rounded-full bg-[#6B8E4E]/10 px-2 py-0.5"
              >
                <Ionicons name="checkmark" size={10} color="#6B8E4E" />
                <Text className="font-body text-[11px] text-[#6B8E4E]">
                  {reason}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
        <Text className="font-display text-base font-bold text-[#9F3F2A]">
          {formatVnd(item.rent_price)}
          <Text className="font-body text-xs font-normal text-[#8A7968]">
            /tháng
          </Text>
        </Text>
      </View>
    </Pressable>
  )
}
