import React, { useEffect, useState, useMemo } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Screen } from '@/shared/ui/screen'
import { PropertyCard } from '@/features/properties/property-card'
import { EmptyState } from '@/shared/ui/empty-state'
import { mobileRepository } from '@/data/repository'
import { useApp } from '@/hooks/use-app'
import type { PropertyDetail } from '@/domain/types'
import { CompareModal } from './components/compare-modal'

export function FavoritesScreen(): React.ReactElement {
  const insets = useSafeAreaInsets()
  const { favorites, showToast } = useApp()
  const [allProperties, setAllProperties] = useState<PropertyDetail[]>([])
  const [loading, setLoading] = useState(true)

  const [compareIds, setCompareIds] = useState<string[]>([])
  const [showCompare, setShowCompare] = useState(false)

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

  const compareProperties = useMemo(() => {
    return favoriteProperties.filter(item => compareIds.includes(item.id))
  }, [favoriteProperties, compareIds])

  const handleToggleCompare = (id: string): void => {
    setCompareIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id)
      } else {
        if (prev.length >= 4) {
          showToast('Bạn chỉ được chọn tối đa 4 căn hộ để so sánh.', 'info')
          return prev
        }
        return [...prev, id]
      }
    })
  }

  return (
    <Screen scroll={false} padded={false}>
      {/* Header bar */}
      <View className="flex-row items-center px-5 pt-3 pb-4 border-b border-border bg-surface justify-between">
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
        <View className="flex-1 bg-slate-50 relative">
          <FlatList
            data={favoriteProperties}
            keyExtractor={item => item.id}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 20,
              gap: 20,
              paddingBottom: compareIds.length >= 2 ? 110 : 40,
            }}
            className="flex-1 bg-transparent"
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <PropertyCard
                property={item}
                onPress={() => router.push(`/properties/${item.id}` as Href)}
                showCompareCheckbox={true}
                isSelected={compareIds.includes(item.id)}
                onToggleCompare={() => handleToggleCompare(item.id)}
              />
            )}
          />

          {/* Sticky Compare Bottom Bar */}
          {compareIds.length >= 2 && (
            <View
              style={{ bottom: Math.max(insets.bottom, 20) }}
              className="absolute left-5 right-5 bg-surface border border-border-strong rounded-2xl p-4 shadow-xl flex-row justify-between items-center z-50"
            >
              <View className="flex-1">
                <Text className="text-fg font-display font-extrabold text-xs">
                  Đang chọn so sánh ({compareIds.length}/4)
                </Text>
                <Text className="text-fg/70 text-[10px] mt-0.5 font-medium">
                  Hỗ trợ cả người dùng chưa đăng nhập
                </Text>
              </View>
              <View className="flex-row gap-2">
                <Pressable
                  onPress={() => setCompareIds([])}
                  className="bg-surface-muted px-3.5 py-2.5 rounded-xl border border-border-strong active:opacity-60"
                >
                  <Text className="text-fg/85 font-display font-bold text-xs">
                    Xóa
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setShowCompare(true)}
                  className="bg-primary px-4 py-2.5 rounded-xl active:opacity-60"
                >
                  <Text className="text-white font-display font-bold text-xs">
                    So sánh ngay
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Compare Modal Panel */}
      <CompareModal
        visible={showCompare}
        onClose={() => setShowCompare(false)}
        compareProperties={compareProperties}
      />
    </Screen>
  )
}
