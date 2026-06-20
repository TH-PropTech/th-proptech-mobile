import React, { useState, useMemo } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
  Alert,
} from 'react-native'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import MapView, { Marker } from 'react-native-maps'
import { Screen } from '@/shared/ui/screen'
import { PropertyCard } from '@/features/properties/property-card'
import { ProjectCard } from '@/features/properties/project-card'
import { BuildingCard } from '@/features/properties/building-card'
import { EmptyState } from '@/shared/ui/empty-state'
import { formatMonthlyRent } from '@/shared/lib/format'
import { useApp } from '@/hooks/use-app'
import { FilterSection } from './components/filter-section'
import { useExploreState } from './use-explore-state'
import { getPropertyCoords, getProjectCoords } from './lib/coords'
import { PropertyPopup, ProjectPopup } from './components/map-popups'
import { CompareModal } from '../properties/components/compare-modal'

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

      {/* Tab Switcher - Căn hộ vs Dự án */}
      <View className="px-5 py-2.5 bg-bg">
        <View className="flex-row rounded-full bg-surface-muted p-1 border border-border">
          <Pressable
            onPress={() => {
              state.setActiveTab('single')
              state.setSelectedMapProp(null)
              state.setSelectedBuildingId(null)
            }}
            style={
              state.activeTab === 'single'
                ? {
                    backgroundColor: '#C65A3A',
                    elevation: 1,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.15,
                    shadowRadius: 1.5,
                  }
                : undefined
            }
            className="flex-1 rounded-full py-2 items-center justify-center"
          >
            <Text
              style={
                state.activeTab === 'single'
                  ? { color: '#FFFFFF' }
                  : { color: '#8E7A6E' }
              }
              className="font-display font-bold text-xs"
            >
              Căn hộ thuê lẻ
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              state.setActiveTab('project')
              state.setSelectedMapProj(null)
              state.setSelectedBuildingId(null)
            }}
            style={
              state.activeTab === 'project'
                ? {
                    backgroundColor: '#C65A3A',
                    elevation: 1,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.15,
                    shadowRadius: 1.5,
                  }
                : undefined
            }
            className="flex-1 rounded-full py-2 items-center justify-center"
          >
            <Text
              style={
                state.activeTab === 'project'
                  ? { color: '#FFFFFF' }
                  : { color: '#8E7A6E' }
              }
              className="font-display font-bold text-xs"
            >
              Dự án / Tòa nhà
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Search Bar & Toggle Filter Button / Drill-down Header */}
      {state.activeTab === 'project' && state.selectedProjectId ? (
        <View className="px-5 py-3 border-b border-border/40 bg-surface flex-row items-center justify-between">
          <View className="flex-1 mr-3">
            <Text className="text-[10px] font-bold text-primary uppercase">
              Đang xem dự án
            </Text>
            <Text
              numberOfLines={1}
              className="font-display text-sm font-bold text-fg mt-0.5"
            >
              {state.allProjects.find(p => p.id === state.selectedProjectId)
                ?.title || 'Chi tiết dự án'}
            </Text>
          </View>
          <Pressable
            onPress={() => state.setSelectedProjectId(null)}
            className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-surface active:opacity-60"
          >
            <Ionicons name="arrow-back" size={14} color="#8E7A6E" />
            <Text className="font-display font-bold text-xs text-muted">
              Quay lại
            </Text>
          </Pressable>
        </View>
      ) : (
        <FilterSection
          activeTab={state.activeTab}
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
      )}

      {/* Selected Building Filter Banner */}
      {state.activeTab === 'single' && state.selectedBuildingId && (
        <View className="px-5 py-2.5 bg-primary/10 border-b border-primary/20 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2 flex-1">
            <Ionicons name="business" size={16} color="#C65A3A" />
            <Text
              className="font-display text-xs font-bold text-primary flex-1"
              numberOfLines={1}
            >
              Đang lọc theo:{' '}
              {state.allProperties.find(
                p => p.buildingId === state.selectedBuildingId
              )?.buildingName || 'Tòa nhà'}
            </Text>
          </View>
          <Pressable
            onPress={() => state.setSelectedBuildingId(null)}
            className="flex-row items-center gap-1 bg-primary px-3 py-1.5 rounded-full active:opacity-60"
          >
            <Ionicons name="close-circle" size={12} color="#FFFFFF" />
            <Text className="font-display font-bold text-[10px] text-white">
              Xóa lọc
            </Text>
          </Pressable>
        </View>
      )}

      {/* Map View or List View */}
      {state.viewMode === 'map' ? (
        <View className="flex-1 bg-[#E5E9F0] relative">
          <MapView
            style={{ flex: 1 }}
            region={state.mapRegion}
            onRegionChangeComplete={region => state.setMapRegion(region)}
          >
            {state.activeTab === 'single'
              ? state.filtered.map(item => (
                  <Marker
                    key={item.id}
                    coordinate={getPropertyCoords(item.id)}
                    onPress={() => {
                      state.setSelectedMapProp(item)
                      state.setSelectedMapProj(null)
                    }}
                  >
                    <View className="bg-primary px-2.5 py-1 rounded-full shadow-lg border border-white items-center">
                      <Text className="text-[9px] font-bold text-white">
                        {formatMonthlyRent(item.priceMonthly)}
                      </Text>
                    </View>
                  </Marker>
                ))
              : state.filteredProjects.map(item => (
                  <Marker
                    key={item.id}
                    coordinate={getProjectCoords(item.id)}
                    onPress={() => {
                      state.setSelectedMapProj(item)
                      state.setSelectedMapProp(null)
                    }}
                  >
                    <View className="bg-accent px-2.5 py-1 rounded-full shadow-lg border border-white items-center">
                      <Text
                        className="text-[9px] font-bold text-fg"
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                    </View>
                  </Marker>
                ))}
          </MapView>

          {/* Selected Property Popup Card */}
          <PropertyPopup
            property={state.selectedMapProp}
            onClose={() => state.setSelectedMapProp(null)}
            onOpenMap={state.handleOpenMap}
          />

          {/* Selected Project Popup Card */}
          <ProjectPopup
            project={state.selectedMapProj}
            onClose={() => state.setSelectedMapProj(null)}
            onOpenMap={state.handleOpenMap}
            onSelect={state.handleProjectPress}
          />
        </View>
      ) : state.activeTab === 'single' ? (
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
              <View className="py-10">
                <EmptyState
                  title="Không tìm thấy căn hộ"
                  message="Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm để tìm căn hộ phù hợp khác."
                  actionLabel="Xóa bộ lọc"
                  onAction={state.resetFilters}
                />
              </View>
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
      ) : state.selectedProjectId ? (
        state.isLoadingBuildings ? (
          <View className="flex-1 items-center justify-center py-20">
            <ActivityIndicator size="large" color="#C65A3A" />
            <Text className="font-body text-xs text-muted mt-3">
              Đang tải danh sách tòa nhà...
            </Text>
          </View>
        ) : (
          <FlatList
            key="building-list"
            data={state.buildings}
            keyExtractor={item => item.id}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 15,
              gap: 16,
              paddingBottom: 40,
            }}
            className="flex-1 bg-transparent"
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <BuildingCard
                building={item}
                onPress={() => {
                  state.setSelectedBuildingId(item.id)
                  state.setActiveTab('single')
                  state.setSelectedProjectId(null)
                }}
                onPress3D={() => {
                  router.push(
                    `/properties/building-3d?title=${encodeURIComponent(item.name)}` as Href
                  )
                }}
              />
            )}
            ListEmptyComponent={
              <View className="py-10">
                <EmptyState
                  title="Không tìm thấy tòa nhà"
                  message="Dự án này chưa có tòa nhà nào được đăng ký."
                  actionLabel="Quay lại danh sách dự án"
                  onAction={() => state.setSelectedProjectId(null)}
                />
              </View>
            }
          />
        )
      ) : (
        <FlatList
          key="project-list"
          data={state.filteredProjects}
          keyExtractor={item => item.id}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 15,
            gap: 16,
            paddingBottom: 40,
          }}
          className="flex-1 bg-transparent"
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <ProjectCard
              project={item}
              onPress={() => state.handleProjectPress(item)}
            />
          )}
          ListEmptyComponent={
            <View className="py-10">
              <EmptyState
                title="Không tìm thấy dự án"
                message="Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm để tìm dự án phù hợp khác."
                actionLabel="Xóa bộ lọc"
                onAction={state.resetFilters}
              />
            </View>
          }
        />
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
