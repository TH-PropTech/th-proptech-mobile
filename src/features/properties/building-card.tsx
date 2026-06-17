import React from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { BuildingDetail } from '@/domain/types'
import { Badge } from '@/shared/ui/badge'

interface BuildingCardProps {
  building: BuildingDetail
  onPress: () => void
  onPress3D?: () => void
}

export function BuildingCard({
  building,
  onPress,
  onPress3D,
}: BuildingCardProps): React.ReactElement {
  const imageUri =
    building.images?.[0] ||
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=85'

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Tòa nhà ${building.name}`}
      onPress={onPress}
      className="h-[290px] overflow-hidden rounded-2xl border border-border bg-surface active:opacity-90"
    >
      <View className="relative">
        <Image
          source={{ uri: imageUri }}
          resizeMode="cover"
          className="h-36 w-full bg-surface-muted"
          accessibilityLabel={`Ảnh tòa nhà ${building.name}`}
        />
        {building.floorsCount && (
          <View className="absolute top-3 right-3">
            <Badge variant="primary">{building.floorsCount} tầng</Badge>
          </View>
        )}
        {building.images360?.length > 0 && (
          <View className="absolute top-3 left-3">
            <Badge variant="success">360° VR</Badge>
          </View>
        )}
      </View>

      <View className="flex-1 justify-between p-4">
        <View className="gap-2">
          {building.projectName && (
            <Text className="text-[10px] font-bold text-primary uppercase">
              {building.projectName}
            </Text>
          )}
          <View>
            <Text
              numberOfLines={1}
              className="font-display text-base font-bold text-fg"
            >
              {building.name}
            </Text>
            {building.location && (
              <Text
                numberOfLines={1}
                className="mt-1 font-body text-xs text-muted"
              >
                {building.location}
              </Text>
            )}
          </View>
        </View>

        {building.description && (
          <Text
            numberOfLines={2}
            className="font-body text-xs text-fg/75 leading-5 mt-1"
          >
            {building.description}
          </Text>
        )}

        <View className="flex-row items-center justify-between pt-2 border-t border-border/40 mt-2">
          {onPress3D ? (
            <Pressable
              onPress={onPress3D}
              className="flex-row items-center gap-1 bg-primary/10 px-2.5 py-1.5 rounded-lg active:opacity-60"
            >
              <Ionicons name="cube-outline" size={12} color="#C65A3A" />
              <Text className="text-[10px] font-bold text-primary">
                Sa bàn 3D
              </Text>
            </Pressable>
          ) : (
            <Text className="font-semibold text-xs text-muted">
              {building.amenities?.length || 0} tiện ích
            </Text>
          )}
          <Pressable onPress={onPress} className="flex-row items-center gap-1">
            <Text className="text-xs font-bold text-primary">Xem căn hộ</Text>
            <Ionicons name="arrow-forward" size={14} color="#C65A3A" />
          </Pressable>
        </View>
      </View>
    </Pressable>
  )
}
