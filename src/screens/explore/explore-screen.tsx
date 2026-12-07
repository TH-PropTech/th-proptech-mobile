import React, { useState, useMemo } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
  Alert,
} from 'react-native'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { PropertyCard } from '@/features/properties/property-card'
import { EmptyState } from '@/shared/ui/empty-state'
import { themeColors } from '@/shared/config/theme'
import { ListingCardSkeletonList } from '@/features/properties/listing-card-skeleton'
import { useApp } from '@/hooks/use-app'
import { FilterSection } from './components/filter-section'
import { useExploreState } from './use-explore-state'
import { PropertyPopup } from './components/map-popups'
import { CompareModal } from '../properties/components/compare-modal'
import { ExploreMapView } from './components/explore-map-view'

export function ExploreScreen(): React.ReactElement {
  const state = useExploreState()
  const { authenticated, showToast } = useApp()

  const [compareIds, setCompareIds] = useState<string[]>([])
  const [showCompare, setShowCompare] = useState(false)

  const compareProperties = useMemo(() => {
    return state.allProperties.filter(p => compareIds.includes(p.id))
  }, [compareIds, state.allProperties])

  const handleToggleCompare = (id: string): void => {
    setCompareIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id)
      } else {
        if (prev.length >= 4) {
          showToast('Chỉ có thể chọn tối đa 4 căn hộ để so sánh.', 'info')
          return prev
        }
        return [...prev, id]
      }
    })
  }

  const listRefreshControl = (
    <RefreshControl
      refreshing={state.refreshing}
      onRefresh={state.refresh}
      tintColor={themeColors.primary}
      colors={[themeColors.primary]}
      title="Đang tải lại…"
      titleColor={themeColors.muted}
    />
  )

  return (
    <Screen scroll={false} padded={false}>
      {/* Aligned Header Row */}
      <View className="px-5 flex-row justify-between items-center bg-bg pt-3 pb-1.5 border-b border-border/40">
        <Text className="font-display text-xl font-bold text-fg">Khám phá</Text>
        <View className="flex-row items-center gap-0.5">
          <Pressable
            onPress={() =>
              state.setViewMode(prev => (prev === 'list' ? 'map' : 'list'))
            }
            className="h-10 w-10 items-center justify-center rounded-full border border-border bg-surface shadow-sm"
          >
            <Ionicons
              name={state.viewMode === 'list' ? 'map-outline' : 'list-outline'}
              size={19}
              color="#C65A3A"
            />
          </Pressable>
          <Pressable
            onPress={() => {
              if (!authenticated) {
                Alert.alert(
                  'Yêu cầu đăng nhập',
                  'Bạn phải đăng nhập mới có thể xem danh sách yêu thích.',
                  [{ text: 'Đóng', style: 'cancel' }]
                )
                return
              }
              router.push('/properties/favorites')
            }}
            className="h-10 w-10 items-center justify-center rounded-full border border-border bg-surface shadow-sm"
          >
            <Ionicons name="heart" size={19} color="#D64545" />
          </Pressable>
        </View>
      </View>

      {/* Search Bar & Toggle Filter Button */}
      <FilterSection
        query={state.query}
        setQuery={state.setQuery}
        triggerSearch={state.triggerSearch}
        showFilters={state.showFilters}
        setShowFilters={state.setShowFilters}
        onlyAvailable={state.onlyAvailable}
        setOnlyAvailable={state.setOnlyAvailable}
        selectedCity={state.selectedCity}
        setSelectedCity={state.setSelectedCity}
        maxPrice={state.maxPrice}
        setMaxPrice={state.setMaxPrice}
        selectedBeds={state.selectedBeds}
        setSelectedBeds={state.setSelectedBeds}
        selectedAmenities={state.selectedAmenities}
        setSelectedAmenities={state.setSelectedAmenities}
        resetFilters={state.resetFilters}
      />

      {/* Map View or List View */}
      {state.viewMode === 'map' ? (
        <View className="flex-1 bg-[#E5E9F0] relative">
          <ExploreMapView
            mapRegion={state.mapRegion}
            setMapRegion={region => state.setMapRegion(region)}
            filteredProperties={state.filtered}
            setSelectedMapProp={state.setSelectedMapProp}
          />

          {state.loadingProperties && (
            <View
              className="absolute inset-0 items-center justify-center bg-bg/60"
              accessible
              accessibilityLabel="Đang tải căn hộ"
              accessibilityState={{ busy: true }}
            >
              <ActivityIndicator size="large" color={themeColors.primary} />
              <Text className="mt-2 text-xs font-medium text-muted">
                Đang tải căn hộ…
              </Text>
            </View>
          )}

          {/* Selected Property Popup Card */}
          <PropertyPopup
            property={state.selectedMapProp}
            onClose={() => state.setSelectedMapProp(null)}
            onOpenMap={state.handleOpenMap}
          />
        </View>
      ) : (
        <View className="flex-1 relative">
          <FlatList
            key="apartment-list"
            data={state.filtered}
            keyExtractor={item => item.id}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 15,
              gap: 16,
              paddingBottom: compareIds.length >= 2 ? 100 : 40,
            }}
            className="flex-1 bg-transparent"
            showsVerticalScrollIndicator={false}
            refreshControl={listRefreshControl}
            renderItem={({ item }) => (
              <PropertyCard
                property={item}
                onPress={() => router.push(`/properties/${item.id}` as Href)}
                showCompareCheckbox={true}
                isSelected={compareIds.includes(item.id)}
                onToggleCompare={() => handleToggleCompare(item.id)}
              />
            )}
            ListEmptyComponent={
              state.loadingProperties ? (
                <ListingCardSkeletonList />
              ) : (
                <View className="py-10">
                  <EmptyState
                    title="Không tìm thấy căn hộ"
                    message="Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm để tìm căn hộ phù hợp khác."
                    actionLabel="Xóa bộ lọc"
                    onAction={state.resetFilters}
                  />
                </View>
              )
            }
          />

          {/* Sticky Compare Bottom Bar */}
          {compareIds.length >= 2 && (
            <View className="absolute bottom-5 left-5 right-5 bg-surface border border-border-strong rounded-2xl p-4 shadow-xl flex-row justify-between items-center z-50">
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

      {/* Comparison Modal Portal Container */}
      <CompareModal
        visible={showCompare}
        onClose={() => setShowCompare(false)}
        compareProperties={compareProperties}
      />
    </Screen>
  )
}
