import React from 'react'
import { View, Text, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'
import type { PropertyDetail, ProjectDetail } from '@/domain/types'
import { formatMonthlyRent } from '@/shared/lib/format'

interface PropertyPopupProps {
  property: PropertyDetail | null
  onClose: () => void
  onOpenMap: (address: string) => void
}

export function PropertyPopup({
  property,
  onClose,
  onOpenMap,
}: PropertyPopupProps): React.ReactElement | null {
  if (!property) return null
  return (
    <View className="absolute bottom-5 left-5 right-5 bg-surface border border-border rounded-2xl p-4 shadow-xl space-y-3 z-20">
      <View className="flex-row justify-between items-start">
        <View className="flex-1">
          <Text className="text-[9px] font-bold text-primary uppercase">
            {property.projectName || property.location}
          </Text>
          <Text
            numberOfLines={1}
            className="font-display text-sm font-bold text-fg"
          >
            {property.title}
          </Text>
          <Text className="text-xs text-primary font-bold mt-0.5">
            {formatMonthlyRent(property.priceMonthly)}
          </Text>
        </View>
        <Pressable onPress={onClose} className="p-1 active:opacity-60">
          <Ionicons name="close" size={18} color="#2B211E" />
        </Pressable>
      </View>

      <View className="flex-row gap-2">
        <Pressable
          onPress={() => {
            onClose()
            router.push(`/properties/${property.id}` as Href)
          }}
          className="flex-1 bg-primary rounded-xl py-2.5 items-center active:bg-primary-hover"
        >
          <Text className="font-display font-bold text-xs text-white">
            Xem chi tiết
          </Text>
        </Pressable>
        <Pressable
          onPress={() => onOpenMap(property.address || '')}
          className="flex-1 bg-surface border border-primary rounded-xl py-2.5 items-center flex-row justify-center gap-1 active:bg-surface-muted"
        >
          <Ionicons name="map-outline" size={14} color="#C65A3A" />
          <Text className="font-display font-bold text-xs text-primary">
            Chỉ đường
          </Text>
        </Pressable>
      </View>
    </View>
  )
}

interface ProjectPopupProps {
  project: ProjectDetail | null
  onClose: () => void
  onOpenMap: (location: string) => void
  onSelect: (project: ProjectDetail) => void
}

export function ProjectPopup({
  project,
  onClose,
  onOpenMap,
  onSelect,
}: ProjectPopupProps): React.ReactElement | null {
  if (!project) return null
  return (
    <View className="absolute bottom-5 left-5 right-5 bg-surface border border-border rounded-2xl p-4 shadow-xl space-y-3 z-20">
      <View className="flex-row justify-between items-start">
        <View className="flex-1">
          <Text className="text-[9px] font-bold text-accent uppercase">
            {project.developer}
          </Text>
          <Text
            numberOfLines={1}
            className="font-display text-sm font-bold text-fg"
          >
            {project.title}
          </Text>
          <Text className="text-xs text-primary font-bold mt-0.5">
            {project.priceRange}
          </Text>
        </View>
        <Pressable onPress={onClose} className="p-1 active:opacity-60">
          <Ionicons name="close" size={18} color="#2B211E" />
        </Pressable>
      </View>

      <View className="flex-row gap-2">
        <Pressable
          onPress={() => {
            onClose()
            onSelect(project)
          }}
          className="flex-1 bg-primary rounded-xl py-2.5 items-center active:bg-primary-hover"
        >
          <Text className="font-display font-bold text-xs text-white">
            Xem chi tiết
          </Text>
        </Pressable>
        <Pressable
          onPress={() => onOpenMap(project.location || '')}
          className="flex-1 bg-surface border border-primary rounded-xl py-2.5 items-center flex-row justify-center gap-1 active:bg-surface-muted"
        >
          <Ionicons name="map-outline" size={14} color="#C65A3A" />
          <Text className="font-display font-bold text-xs text-primary">
            Chỉ đường
          </Text>
        </Pressable>
      </View>
    </View>
  )
}
