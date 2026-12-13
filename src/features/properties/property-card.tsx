import { Image, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { PropertySummary } from '@/domain/types'
import { formatMonthlyRent } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge'
import { useApp } from '@/hooks/use-app'
import { getAvailabilityBadge } from './availability-badge'
import { MatchBadge } from '@/features/ai-recommendation/match-badge'

interface PropertyCardProps {
  property: PropertySummary
  onPress: () => void
  showCompareCheckbox?: boolean
  isSelected?: boolean
  onToggleCompare?: () => void
  /** Căn nằm trong gợi ý theo nhu cầu đã lưu của người xem. */
  isMatch?: boolean
}

const statusLabels: Record<
  string,
  {
    text: string
    variant: 'success' | 'warning' | 'muted' | 'danger' | 'primary'
  }
> = {
  available: { text: 'Còn trống', variant: 'success' as const },
  pending: { text: 'Đang chờ cọc', variant: 'warning' as const },
  updating: { text: 'Đang cập nhật', variant: 'muted' as const },
  rejected: { text: 'Bị từ chối', variant: 'danger' as const },
  expired: { text: 'Hết hạn', variant: 'muted' as const },
  unavailable: { text: 'Không khả dụng', variant: 'muted' as const },
}

const unknownStatus = { text: 'Không xác định', variant: 'muted' as const }

export function PropertyCard({
  property,
  onPress,
  showCompareCheckbox = false,
  isSelected = false,
  onToggleCompare,
  isMatch = false,
}: PropertyCardProps): React.ReactElement {
  const { favorites, toggleFavorite } = useApp()
  const favorite = favorites.includes(property.id)
  // An approved listing shows whether it can actually be rented; other states keep the listing label.
  const availability =
    property.status === 'available' ? getAvailabilityBadge(property) : null
  const status = availability
    ? { text: availability.label, variant: availability.variant }
    : (statusLabels[property.status] ?? unknownStatus)

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${property.title}, ${formatMonthlyRent(property.priceMonthly)}`}
      onPress={onPress}
      className="overflow-hidden rounded-2xl border border-border bg-surface active:opacity-90"
    >
      <View className="relative">
        <Image
          source={{ uri: property.image }}
          resizeMode="cover"
          className="h-44 w-full bg-surface-muted"
          accessibilityLabel={`Ảnh ${property.title}`}
        />
        {showCompareCheckbox && (
          <Pressable
            onPress={event => {
              event.stopPropagation()
              onToggleCompare?.()
            }}
            className="absolute left-3 top-3 h-11 w-11 items-center justify-center rounded-full bg-black/45 z-10 active:scale-95"
          >
            <Ionicons
              name={isSelected ? 'checkbox' : 'square-outline'}
              size={22}
              color={isSelected ? '#C65A3A' : '#FFFFFF'}
            />
          </Pressable>
        )}
        <View
          className={`absolute top-3 ${showCompareCheckbox ? 'left-16' : 'left-3'}`}
        >
          <Badge variant={status.variant}>{status.text}</Badge>
        </View>
        {isMatch ? (
          <View className="absolute bottom-3 left-3">
            <MatchBadge />
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            favorite ? 'Bỏ khỏi yêu thích' : 'Thêm vào yêu thích'
          }
          onPress={event => {
            event.stopPropagation()
            toggleFavorite(property.id, property.title)
          }}
          className="absolute right-3 top-3 h-11 w-11 items-center justify-center rounded-full bg-black/45"
        >
          <Ionicons
            name={favorite ? 'heart' : 'heart-outline'}
            size={21}
            color={favorite ? '#D64545' : '#FFFFFF'}
          />
        </Pressable>
      </View>
      <View className="gap-3 p-4">
        <View className="gap-1">
          {property.projectName || property.verified ? (
            <View className="flex-row items-center gap-1.5">
              {property.verified ? (
                <Ionicons name="checkmark-circle" size={15} color="#6B8E4E" />
              ) : null}
              <Text
                numberOfLines={1}
                className="font-medium text-xs text-muted flex-1"
              >
                {property.projectName || 'Đã xác minh'}
              </Text>
            </View>
          ) : null}
          <Text
            numberOfLines={2}
            className="font-display text-base leading-6 text-fg"
          >
            {property.title}
          </Text>
        </View>
        <View className="flex-row items-end justify-between gap-3 pt-2">
          <View className="flex-1">
            <Text className="font-bold text-base text-primary">
              {formatMonthlyRent(property.priceMonthly)}
            </Text>
            <Text
              numberOfLines={1}
              className="mt-1 font-body text-xs text-muted"
            >
              {property.location}
            </Text>
          </View>
          <Text className="font-semibold text-xs text-muted shrink-0">
            {property.area} m² · {property.bedrooms} PN
          </Text>
        </View>
      </View>
    </Pressable>
  )
}
