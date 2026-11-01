import React, { useEffect, useState, useMemo, useCallback } from 'react'
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native'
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
  const { favorites, showToast, refreshFavorites, clearFavorites } = useApp()
  const [allProperties, setAllProperties] = useState<PropertyDetail[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const [compareIds, setCompareIds] = useState<string[]>([])
  const [showCompare, setShowCompare] = useState(false)

  const loadProperties = useCallback(async () => {
    try {
      const data = await mobileRepository.listProperties()
      setAllProperties(data)
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('Failed to load properties in FavoritesScreen:', err)
    }
  }, [])

  useEffect(() => {
    void loadProperties().finally(() => {
      setLoading(false)
    })
  }, [loadProperties])

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await Promise.all([
        loadProperties(),
        refreshFavorites ? refreshFavorites() : Promise.resolve(),
      ])
    } finally {
      setRefreshing(false)
    }
  }, [loadProperties, refreshFavorites])

  // Active favorite properties list
  const favoriteProperties = useMemo(() => {
    return allProperties.filter(item => favorites.includes(item.id))
  }, [allProperties, favorites])

  const compareProperties = useMemo(() => {
    return favoriteProperties.filter(item => compareIds.includes(item.id))
  }, [favoriteProperties, compareIds])

  const unavailableCount = useMemo(() => {
    return favoriteProperties.filter(item => item.status !== 'available').length
  }, [favoriteProperties])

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

  const handleClearAll = (): void => {
    Alert.alert(
      'Xóa danh sách yêu thích',
      'Bạn có chắc chắn muốn xóa toàn bộ căn hộ khỏi danh sách đã lưu?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa tất cả',
          style: 'destructive',
          onPress: async () => {
            if (clearFavorites) {
              await clearFavorites()
            }
            setCompareIds([])
            showToast('Đã xóa toàn bộ danh sách yêu thích', 'info')
          },
        },
      ]
    )
  }

  return (
    <Screen scroll={false} padded={false}>
      {/* Header bar */}
      <View className="flex-row items-center px-5 pt-3 pb-4 border-b border-border bg-surface justify-between">
        <View className="flex-row items-center">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center rounded-full bg-surface-muted border border-border active:bg-border/60"
          >
            <Ionicons name="arrow-back" size={20} color="#C65A3A" />
          </Pressable>
          <Text className="font-display font-bold text-lg text-fg ml-4">
            Căn hộ đã lưu ({favoriteProperties.length})
          </Text>
        </View>

        {favoriteProperties.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Xóa tất cả"
            onPress={handleClearAll}
            className="px-3.5 py-2 min-h-11 justify-center rounded-lg bg-surface-muted border border-border active:opacity-60"
          >
            <Text className="font-medium text-xs text-rose-600">
              Xóa tất cả
            </Text>
          </Pressable>
        )}
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <Text className="font-body text-xs text-muted">Đang tải...</Text>
        </View>
      ) : favoriteProperties.length === 0 ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: 20,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#C65A3A']}
              tintColor="#C65A3A"
            />
          }
        >
          <EmptyState
            title="Chưa lưu căn hộ nào"
            message="Nhấn vào biểu tượng trái tim trên các căn hộ chung cư bạn quan tâm để lưu lại danh sách tại đây."
            actionLabel="Tìm kiếm căn hộ"
            onAction={() => router.replace('/(tabs)/explore')}
          />
        </ScrollView>
      ) : (
        <View className="flex-1 bg-slate-50 relative">
          <FlatList
            data={favoriteProperties}
            keyExtractor={item => item.id}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#C65A3A']}
                tintColor="#C65A3A"
              />
            }
            ListHeaderComponent={
              unavailableCount > 0 ? (
                <View className="mb-2 p-3 bg-amber-50 border border-amber-200 rounded-xl flex-row items-center gap-2">
                  <Ionicons
                    name="information-circle-outline"
                    size={16}
                    color="#D97706"
                  />
                  <Text className="text-amber-800 text-xs flex-1">
                    Có {unavailableCount} căn hộ đã thay đổi trạng thái hoặc
                    không còn trống.
                  </Text>
                </View>
              ) : null
            }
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
