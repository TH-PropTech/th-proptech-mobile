import { useEffect, useState } from 'react'
import {
  FlatList,
  Pressable,
  Text,
  View,
  ScrollView,
  Modal,
} from 'react-native'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { PropertyCard } from '@/features/properties/property-card'
import { EmptyState } from '@/shared/ui/empty-state'
import { mobileRepository } from '@/data/repository'
import { useApp } from '@/hooks/use-app'
import type { PropertyDetail } from '@/domain/types'
import { formatMonthlyRent } from '@/shared/lib/format'

export function FavoritesScreen(): React.ReactElement {
  const { favorites } = useApp()
  const [allProperties, setAllProperties] = useState<PropertyDetail[]>([])
  const [loading, setLoading] = useState(true)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [showCompareModal, setShowCompareModal] = useState(false)

  useEffect(() => {
    void mobileRepository.listProperties().then(data => {
      setAllProperties(data)
      setLoading(false)
    })
  }, [])

  const favoriteProperties = allProperties.filter(item =>
    favorites.includes(item.id)
  )

  const compareProperties = allProperties.filter(item =>
    compareIds.includes(item.id)
  )

  const handleToggleCompare = (id: string): void => {
    setCompareIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    )
  }

  const handleClearCompare = (): void => {
    setCompareIds([])
  }

  return (
    <Screen scroll={false} padded={false}>
      {/* Header bar with Back button */}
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
        {compareIds.length > 0 && (
          <Pressable onPress={handleClearCompare}>
            <Text className="text-xs font-bold text-muted">Xóa chọn</Text>
          </Pressable>
        )}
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
        <View className="flex-1">
          <FlatList
            data={favoriteProperties}
            keyExtractor={item => item.id}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 20,
              gap: 20,
              paddingBottom: compareIds.length > 0 ? 100 : 40,
            }}
            className="flex-1 bg-transparent"
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <PropertyCard
                property={item}
                showCompareCheckbox={true}
                isSelected={compareIds.includes(item.id)}
                onToggleCompare={() => handleToggleCompare(item.id)}
                onPress={() => router.push(`/properties/${item.id}` as Href)}
              />
            )}
          />

          {/* Floating Compare Bar */}
          {compareIds.length > 0 && (
            <View className="absolute bottom-6 left-5 right-5 bg-surface border border-border rounded-full py-3 px-5 shadow-lg flex-row items-center justify-between z-10">
              <View className="flex-row items-center gap-2">
                <View className="bg-primary h-6 w-6 rounded-full items-center justify-center">
                  <Text className="text-xs font-bold text-white">
                    {compareIds.length}
                  </Text>
                </View>
                <Text className="font-body text-xs text-muted">
                  Căn hộ đã chọn
                </Text>
              </View>

              <Pressable
                disabled={compareIds.length < 2}
                onPress={() => setShowCompareModal(true)}
                className={`bg-primary rounded-full px-5 py-2.5 active:scale-95 ${compareIds.length < 2 ? 'opacity-50' : ''}`}
              >
                <Text className="font-display font-bold text-xs text-white">
                  So sánh ngay
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* Compare Modal */}
      <Modal
        visible={showCompareModal}
        animationType="slide"
        transparent={true}
      >
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-surface rounded-t-3xl h-[80%] p-5 space-y-4">
            {/* Modal Header */}
            <View className="flex-row items-center justify-between border-b border-border pb-3">
              <View>
                <Text className="font-display font-bold text-base text-fg">
                  So sánh căn hộ
                </Text>
                <Text className="font-body text-[10px] text-muted">
                  Đối chiếu các thông số căn hộ
                </Text>
              </View>
              <Pressable
                onPress={() => setShowCompareModal(false)}
                className="h-8 w-8 items-center justify-center rounded-full bg-surface-muted border border-border"
              >
                <Ionicons name="close" size={18} color="#2E3440" />
              </Pressable>
            </View>

            {/* Comparison Scroll Grid */}
            <ScrollView
              horizontal={true}
              showsHorizontalScrollIndicator={false}
              className="flex-1"
            >
              <View className="flex-row">
                {/* Labels column */}
                <View className="w-28 border-r border-border/60 pr-3 gap-6 pt-3">
                  <Text className="font-bold text-[10px] text-muted uppercase">
                    Thông số
                  </Text>
                  <Text className="font-semibold text-xs text-muted">
                    Giá thuê
                  </Text>
                  <Text className="font-semibold text-xs text-muted">
                    Diện tích
                  </Text>
                  <Text className="font-semibold text-xs text-muted">
                    Phòng ngủ
                  </Text>
                  <Text className="font-semibold text-xs text-muted">
                    Vị trí
                  </Text>
                </View>

                {/* Values columns */}
                {compareProperties.map(item => (
                  <View
                    key={item.id}
                    className="w-44 px-3 gap-6 pt-3 border-r border-border/30"
                  >
                    <Text
                      numberOfLines={2}
                      className="font-display font-bold text-xs text-fg h-8"
                    >
                      {item.title}
                    </Text>
                    <Text className="font-bold text-xs text-primary">
                      {formatMonthlyRent(item.priceMonthly)}
                    </Text>
                    <Text className="font-body text-xs text-fg">
                      {item.area} m²
                    </Text>
                    <Text className="font-body text-xs text-fg">
                      {item.bedrooms} PN
                    </Text>
                    <Text
                      numberOfLines={2}
                      className="font-body text-[10px] text-muted"
                    >
                      {item.location}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>

            {/* Footer */}
            <View className="border-t border-border pt-4">
              <Pressable
                onPress={() => setShowCompareModal(false)}
                className="w-full bg-surface-muted border border-border rounded-xl py-3 items-center"
              >
                <Text className="font-display font-bold text-xs text-fg">
                  Đóng
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  )
}
