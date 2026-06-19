import React, { useEffect, useState, useMemo } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { PropertyCard } from '@/features/properties/property-card'
import { EmptyState } from '@/shared/ui/empty-state'
import { mobileRepository } from '@/data/repository'
import { useApp } from '@/hooks/use-app'
import type { PropertyDetail } from '@/domain/types'

export function FavoritesScreen(): React.ReactElement {
  const { favorites } = useApp()
  const [allProperties, setAllProperties] = useState<PropertyDetail[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void mobileRepository.listProperties().then(data => {
      setAllProperties(data)
      setLoading(false)
    })
  }, [])

  // Active favorite properties list
  const favoriteProperties = useMemo(() => {
    return allProperties.filter(item => favorites.includes(item.id))
  }, [allProperties, favorites])

  return (
    <Screen scroll={false} padded={false}>
      {/* Header bar */}
      <View className="flex-row items-center px-5 pt-14 pb-4 border-b border-border bg-surface justify-between">
        <View className="flex-row items-center">
          <Pressable
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center rounded-full bg-surface-muted border border-border active:bg-border/60"
          >
            <Ionicons name="arrow-back" size={20} color="#C65A3A" />
          </Pressable>
          <Text className="font-display font-bold text-lg text-fg ml-4">
            Căn hộ đã lưu ({favoriteProperties.length})
          </Text>
        </View>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <Text className="font-body text-xs text-muted">Đang tải...</Text>
        </View>
      ) : favoriteProperties.length === 0 ? (
        <View className="flex-1 justify-center px-5">
          <EmptyState
            title="Chưa lưu căn hộ nào"
            message="Nhấn vào biểu tượng trái tim trên các căn hộ chung cư bạn quan tâm để lưu lại danh sách tại đây."
            actionLabel="Tìm kiếm căn hộ"
            onAction={() => router.replace('/(tabs)/explore')}
          />
        </View>
      ) : (
        <View className="flex-1 bg-slate-50">
          <FlatList
            data={favoriteProperties}
            keyExtractor={item => item.id}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 20,
              gap: 20,
              paddingBottom: 40,
            }}
            className="flex-1 bg-transparent"
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <PropertyCard
                property={item}
                onPress={() => router.push(`/properties/${item.id}` as Href)}
              />
            )}
          />
        </View>
      )}
    </Screen>
  )
}
