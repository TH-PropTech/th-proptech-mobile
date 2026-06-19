import React from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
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
import { FilterSection } from './components/filter-section'
import { useExploreState } from './use-explore-state'

const getPropertyCoords = (
  propId: string
): { latitude: number; longitude: number } => {
  switch (propId) {
    case 'PROP-CAR-101': // Vinhomes Central Park
      return { latitude: 10.7951, longitude: 106.7218 }
    case 'PROP-CAR-102': // Masteri Thảo Điền
      return { latitude: 10.8015, longitude: 106.7525 }
    case 'PROP-CAR-103': // Sunrise City
      return { latitude: 10.741, longitude: 106.7011 }
    case 'PROP-CAR-104': // Discovery Complex
      return { latitude: 21.036, longitude: 105.7972 }
    case 'PROP-CAR-105': // Vinhomes Smart City
      return { latitude: 21.0093, longitude: 105.7423 }
    case 'PROP-CAR-106': // Khúc Thừa Dụ
      return { latitude: 21.0345, longitude: 105.795 }
    default:
      return { latitude: 10.7951, longitude: 106.7218 }
  }
}

const getProjectCoords = (
  projId: string
): { latitude: number; longitude: number } => {
  switch (projId) {
    case 'proj-1': // Vinhomes Central Park
      return { latitude: 10.7951, longitude: 106.7218 }
    case 'proj-2': // Masteri Thảo Điền
      return { latitude: 10.8015, longitude: 106.7525 }
    case 'proj-3': // Empire City
      return { latitude: 10.7725, longitude: 106.723 }
    default:
      return { latitude: 10.7951, longitude: 106.7218 }
  }
}

export function ExploreScreen(): React.ReactElement {
  const state = useExploreState()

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
            onPress={() => router.push('/properties/favorites')}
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
          {state.selectedMapProp && (
            <View className="absolute bottom-5 left-5 right-5 bg-surface border border-border rounded-2xl p-4 shadow-xl space-y-3 z-20">
              <View className="flex-row justify-between items-start">
                <View className="flex-1">
                  <Text className="text-[9px] font-bold text-primary uppercase">
                    {state.selectedMapProp.projectName ||
                      state.selectedMapProp.location}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="font-display text-sm font-bold text-fg"
                  >
                    {state.selectedMapProp.title}
                  </Text>
                  <Text className="text-xs text-primary font-bold mt-0.5">
                    {formatMonthlyRent(state.selectedMapProp.priceMonthly)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => state.setSelectedMapProp(null)}
                  className="p-1 active:opacity-60"
                >
                  <Ionicons name="close" size={18} color="#2B211E" />
                </Pressable>
              </View>

              <View className="flex-row gap-2">
                <Pressable
                  onPress={() => {
                    state.setSelectedMapProp(null)
                    router.push(
                      `/properties/${state.selectedMapProp?.id}` as Href
                    )
                  }}
                  className="flex-1 bg-primary rounded-xl py-2.5 items-center active:bg-primary-hover"
                >
                  <Text className="font-display font-bold text-xs text-white">
                    Xem chi tiết
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    state.handleOpenMap(state.selectedMapProp?.address || '')
                  }
                  className="flex-1 bg-surface border border-primary rounded-xl py-2.5 items-center flex-row justify-center gap-1 active:bg-surface-muted"
                >
                  <Ionicons name="map-outline" size={14} color="#C65A3A" />
                  <Text className="font-display font-bold text-xs text-primary">
                    Chỉ đường
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Selected Project Popup Card */}
          {state.selectedMapProj && (
            <View className="absolute bottom-5 left-5 right-5 bg-surface border border-border rounded-2xl p-4 shadow-xl space-y-3 z-20">
              <View className="flex-row justify-between items-start">
                <View className="flex-1">
                  <Text className="text-[9px] font-bold text-accent uppercase">
                    {state.selectedMapProj.developer}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="font-display text-sm font-bold text-fg"
                  >
                    {state.selectedMapProj.title}
                  </Text>
                  <Text className="text-xs text-primary font-bold mt-0.5">
                    {state.selectedMapProj.priceRange}
                  </Text>
                </View>
                <Pressable
                  onPress={() => state.setSelectedMapProj(null)}
                  className="p-1 active:opacity-60"
                >
                  <Ionicons name="close" size={18} color="#2B211E" />
                </Pressable>
              </View>

              <View className="flex-row gap-2">
                <Pressable
                  onPress={() => {
                    const proj = state.selectedMapProj
                    state.setSelectedMapProj(null)
                    if (proj) {
                      state.handleProjectPress(proj)
                    }
                  }}
                  className="flex-1 bg-primary rounded-xl py-2.5 items-center active:bg-primary-hover"
                >
                  <Text className="font-display font-bold text-xs text-white">
                    Xem chi tiết
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    state.handleOpenMap(state.selectedMapProj?.location || '')
                  }
                  className="flex-1 bg-surface border border-primary rounded-xl py-2.5 items-center flex-row justify-center gap-1 active:bg-surface-muted"
                >
                  <Ionicons name="map-outline" size={14} color="#C65A3A" />
                  <Text className="font-display font-bold text-xs text-primary">
                    Chỉ đường
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      ) : state.activeTab === 'single' ? (
        <FlatList
          key="apartment-list"
          data={state.filtered}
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
            <PropertyCard
              property={item}
              onPress={() => router.push(`/properties/${item.id}` as Href)}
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
    </Screen>
  )
}
