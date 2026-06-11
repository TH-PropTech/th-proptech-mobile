import { Image, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { PropertySummary } from '@/domain/types'
import { formatMonthlyRent } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge'
import { useApp } from '@/hooks/use-app'

interface PropertyCardProps {
  property: PropertySummary
  onPress: () => void
}

const statusLabels = {
  available: { text: 'Còn trống', variant: 'success' as const },
  pending: { text: 'Đang chờ cọc', variant: 'warning' as const },
  updating: { text: 'Đang cập nhật', variant: 'muted' as const },
}

export function PropertyCard({
  property,
  onPress,
}: PropertyCardProps): React.ReactElement {
  const { favorites, toggleFavorite } = useApp()
  const favorite = favorites.includes(property.id)
  const status = statusLabels[property.status]

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${property.title}, ${formatMonthlyRent(property.priceMonthly)}`}
      onPress={onPress}
      className="h-[340px] overflow-hidden rounded-2xl border border-border bg-surface active:opacity-90"
    >
      <View className="relative">
        <Image
          source={{ uri: property.image }}
          resizeMode="cover"
          className="h-44 w-full bg-surface-muted"
          accessibilityLabel={`Ảnh ${property.title}`}
        />
        <View className="absolute left-3 top-3">
          <Badge variant={status.variant}>{status.text}</Badge>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={favorite ? 'Bỏ khỏi yêu thích' : 'Thêm vào yêu thích'}
          onPress={(event) => {
            event.stopPropagation()
            toggleFavorite(property.id)
          }}
          className="absolute right-3 top-3 h-11 w-11 items-center justify-center rounded-full bg-black/45"
        >
          <Ionicons
            name={favorite ? 'heart' : 'heart-outline'}
            size={21}
            color={favorite ? '#F2B66D' : '#FFFFFF'}
          />
        </Pressable>
      </View>
      <View className="flex-1 justify-between p-4">
        <View className="gap-1">
          <View className="flex-row items-center gap-1.5">
            {property.verified ? (
              <Ionicons name="checkmark-circle" size={15} color="#6B8E4E" />
            ) : null}
            <Text numberOfLines={1} className="font-medium text-xs text-muted flex-1">
              {property.projectName || property.location}
            </Text>
          </View>
          <Text numberOfLines={2} className="font-display text-base leading-6 text-fg">
            {property.title}
          </Text>
        </View>
        <View className="flex-row items-end justify-between gap-3 pt-2">
          <View className="flex-1">
            <Text className="font-bold text-base text-primary">
              {formatMonthlyRent(property.priceMonthly)}
            </Text>
            <Text numberOfLines={1} className="mt-1 font-body text-xs text-muted">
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
