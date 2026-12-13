import React from 'react'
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
import { useMatchedApartmentIds } from '@/features/ai-recommendation'
import { FilterSection } from './components/filter-section'
import { useExploreState } from './use-explore-state'

export function ExploreScreen(): React.ReactElement {
  const state = useExploreState()
  const { authenticated } = useApp()
  const matchedIds = useMatchedApartmentIds(authenticated)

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

      {/* List View */}
      {
        <View className="flex-1 relative">
          <FlatList
            key="apartment-list"
            data={state.filtered}
            keyExtractor={item => item.id}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 15,
              gap: 16,
              paddingBottom: 112,
            }}
            className="flex-1 bg-transparent"
            showsVerticalScrollIndicator={false}
            refreshControl={listRefreshControl}
            onEndReached={state.loadMore}
            onEndReachedThreshold={0.4}
            renderItem={({ item }) => (
              <PropertyCard
                property={item}
                onPress={() => router.push(`/properties/${item.id}` as Href)}
                isMatch={matchedIds.has(item.id)}
              />
            )}
            ListFooterComponent={
              state.loadingMore ? (
                <View className="py-4 items-center">
                  <ActivityIndicator size="small" color={themeColors.primary} />
                </View>
              ) : null
            }
            ListEmptyComponent={
              state.loadingProperties ? (
                <ListingCardSkeletonList />
              ) : state.error ? (
                <View className="py-10">
                  <EmptyState
                    title="Không thể tải danh sách căn hộ"
                    message={state.error}
                    actionLabel="Thử lại"
                    onAction={state.retry}
                  />
                </View>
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
        </View>
      }
    </Screen>
  )
}
