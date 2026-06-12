import { useEffect, useState } from 'react'
import {
  FlatList,
  Pressable,
  Text,
  View,
  Alert,
  Linking,
  Platform,
} from 'react-native'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import MapView, { Marker } from 'react-native-maps'
import { Screen } from '@/shared/ui/screen'
import { PropertyCard } from '@/features/properties/property-card'
import { ProjectCard } from '@/features/properties/project-card'
import { EmptyState } from '@/shared/ui/empty-state'
import { filterProperties } from '@/domain/property-filter'
import { mobileRepository } from '@/data/repository'
import type {
  PropertyDetail,
  PropertyFilters,
  ProjectDetail,
} from '@/domain/types'
import { formatMonthlyRent } from '@/shared/lib/format'
import { FilterSection } from './components/filter-section'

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
  const [allProperties, setAllProperties] = useState<PropertyDetail[]>([])
  const [allProjects, setAllProjects] = useState<ProjectDetail[]>([])

  const [filtered, setFiltered] = useState<PropertyDetail[]>([])
  const [filteredProjects, setFilteredProjects] = useState<ProjectDetail[]>([])

  const [activeTab, setActiveTab] = useState<'single' | 'project'>('single')
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list')
  const [selectedMapProp, setSelectedMapProp] = useState<PropertyDetail | null>(
    null
  )
  const [selectedMapProj, setSelectedMapProj] = useState<ProjectDetail | null>(
    null
  )

  // Filter states
  const [query, setQuery] = useState('')
  const [selectedCity, setSelectedCity] = useState<string | undefined>(
    undefined
  )
  const [maxPrice, setMaxPrice] = useState<number | undefined>(undefined)
  const [selectedBeds, setSelectedBeds] = useState<number | undefined>(
    undefined
  )
  const [onlyAvailable, setOnlyAvailable] = useState(true)
  const [showFilters, setShowFilters] = useState(false)

  const [mapRegion, setMapRegion] = useState({
    latitude: 10.7951,
    longitude: 106.7218,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  })

  useEffect(() => {
    if (selectedCity === 'Hà Nội') {
      setMapRegion({
        latitude: 21.0285,
        longitude: 105.8542,
        latitudeDelta: 0.15,
        longitudeDelta: 0.15,
      })
    } else {
      setMapRegion({
        latitude: 10.7951,
        longitude: 106.7218,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      })
    }
  }, [selectedCity])

  // Load initial data
  useEffect(() => {
    void mobileRepository.listProperties().then(data => {
      setAllProperties(data)
    })
    void mobileRepository.listProjects().then(data => {
      setAllProjects(data)
    })
  }, [])

  // Apply filtering
  useEffect(() => {
    // 1. Filter Properties
    const filters: PropertyFilters = {
      query: query || undefined,
      city: selectedCity,
      maxPrice,
      bedrooms: selectedBeds,
      onlyAvailable,
    }
    const result = filterProperties(allProperties, filters) as PropertyDetail[]
    setFiltered(result)

    // 2. Filter Projects
    const q = query.trim().toLowerCase()
    const cityNormalized = selectedCity ? selectedCity.toLowerCase() : ''

    const filteredProjs = allProjects.filter(proj => {
      if (q) {
        const matchTitle = proj.title.toLowerCase().includes(q)
        const matchDev = proj.developer.toLowerCase().includes(q)
        const matchLoc = proj.location.toLowerCase().includes(q)
        if (!matchTitle && !matchDev && !matchLoc) return false
      }
      if (selectedCity) {
        if (!proj.location.toLowerCase().includes(cityNormalized)) return false
      }
      if (maxPrice !== undefined) {
        const hasMatchingUnit = proj.units.some(
          unit => unit.priceMonthly <= maxPrice
        )
        if (!hasMatchingUnit) return false
      }
      if (selectedBeds !== undefined) {
        const hasMatchingUnit = proj.units.some(
          unit => unit.bedrooms === selectedBeds
        )
        if (!hasMatchingUnit) return false
      }
      return true
    })
    setFilteredProjects(filteredProjs)
  }, [
    allProperties,
    allProjects,
    query,
    selectedCity,
    maxPrice,
    selectedBeds,
    onlyAvailable,
  ])

  const resetFilters = (): void => {
    setQuery('')
    setSelectedCity(undefined)
    setMaxPrice(undefined)
    setSelectedBeds(undefined)
    setOnlyAvailable(true)
  }

  const handleProjectPress = (project: ProjectDetail): void => {
    Alert.alert(
      project.title,
      `Chủ đầu tư: ${project.developer}\n` +
        `Vị trí: ${project.location}\n` +
        `Quy mô: ${project.scale}\n` +
        `Mức giá: ${project.priceRange}\n` +
        `Trạng thái: ${project.status}\n\n` +
        `Mô tả: ${project.description}\n\n` +
        `Tiện ích nổi bật:\n${project.amenities.map(a => `• ${a}`).join('\n')}`,
      [{ text: 'Đóng', style: 'cancel' }]
    )
  }

  const handleOpenMap = (address: string): void => {
    const url = Platform.select({
      ios: `maps:0,0?q=${encodeURIComponent(address)}`,
      android: `geo:0,0?q=${encodeURIComponent(address)}`,
      default: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
    })

    void Linking.canOpenURL(url)
      .then(supported => {
        if (supported) {
          void Linking.openURL(url)
        } else {
          const webUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
          void Linking.openURL(webUrl)
        }
      })
      .catch(() => {
        Alert.alert('Lỗi', 'Không thể mở bản đồ.')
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
              setViewMode(prev => (prev === 'list' ? 'map' : 'list'))
            }
            className="h-10 w-10 items-center justify-center rounded-full border border-border bg-surface shadow-sm"
          >
            <Ionicons
              name={viewMode === 'list' ? 'map-outline' : 'list-outline'}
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
              setActiveTab('single')
              setSelectedMapProp(null)
            }}
            style={
              activeTab === 'single'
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
                activeTab === 'single'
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
              setActiveTab('project')
              setSelectedMapProj(null)
            }}
            style={
              activeTab === 'project'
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
                activeTab === 'project'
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

      {/* Search Bar & Toggle Filter Button */}
      <FilterSection
        activeTab={activeTab}
        query={query}
        setQuery={setQuery}
        showFilters={showFilters}
        setShowFilters={setShowFilters}
        onlyAvailable={onlyAvailable}
        setOnlyAvailable={setOnlyAvailable}
        selectedCity={selectedCity}
        setSelectedCity={setSelectedCity}
        maxPrice={maxPrice}
        setMaxPrice={setMaxPrice}
        selectedBeds={selectedBeds}
        setSelectedBeds={setSelectedBeds}
        resetFilters={resetFilters}
      />

      {/* Map View or List View */}
      {viewMode === 'map' ? (
        <View className="flex-1 bg-[#E5E9F0] relative">
          <MapView
            style={{ flex: 1 }}
            region={mapRegion}
            onRegionChangeComplete={region => setMapRegion(region)}
          >
            {activeTab === 'single'
              ? filtered.map(item => (
                  <Marker
                    key={item.id}
                    coordinate={getPropertyCoords(item.id)}
                    onPress={() => {
                      setSelectedMapProp(item)
                      setSelectedMapProj(null)
                    }}
                  >
                    <View className="bg-primary px-2.5 py-1 rounded-full shadow-lg border border-white items-center">
                      <Text className="text-[9px] font-bold text-white">
                        {formatMonthlyRent(item.priceMonthly)}
                      </Text>
                    </View>
                  </Marker>
                ))
              : filteredProjects.map(item => (
                  <Marker
                    key={item.id}
                    coordinate={getProjectCoords(item.id)}
                    onPress={() => {
                      setSelectedMapProj(item)
                      setSelectedMapProp(null)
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
          {selectedMapProp && (
            <View className="absolute bottom-5 left-5 right-5 bg-surface border border-border rounded-2xl p-4 shadow-xl space-y-3 z-20">
              <View className="flex-row justify-between items-start">
                <View className="flex-1">
                  <Text className="text-[9px] font-bold text-primary uppercase">
                    {selectedMapProp.projectName || selectedMapProp.location}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="font-display text-sm font-bold text-fg"
                  >
                    {selectedMapProp.title}
                  </Text>
                  <Text className="text-xs text-primary font-bold mt-0.5">
                    {formatMonthlyRent(selectedMapProp.priceMonthly)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setSelectedMapProp(null)}
                  className="p-1 active:opacity-60"
                >
                  <Ionicons name="close" size={18} color="#2B211E" />
                </Pressable>
              </View>

              <View className="flex-row gap-2">
                <Pressable
                  onPress={() => {
                    setSelectedMapProp(null)
                    router.push(`/properties/${selectedMapProp.id}` as Href)
                  }}
                  className="flex-1 bg-primary rounded-xl py-2.5 items-center active:bg-primary-hover"
                >
                  <Text className="font-display font-bold text-xs text-white">
                    Xem chi tiết
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => handleOpenMap(selectedMapProp.address)}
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
          {selectedMapProj && (
            <View className="absolute bottom-5 left-5 right-5 bg-surface border border-border rounded-2xl p-4 shadow-xl space-y-3 z-20">
              <View className="flex-row justify-between items-start">
                <View className="flex-1">
                  <Text className="text-[9px] font-bold text-accent uppercase">
                    {selectedMapProj.developer}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="font-display text-sm font-bold text-fg"
                  >
                    {selectedMapProj.title}
                  </Text>
                  <Text className="text-xs text-primary font-bold mt-0.5">
                    {selectedMapProj.priceRange}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setSelectedMapProj(null)}
                  className="p-1 active:opacity-60"
                >
                  <Ionicons name="close" size={18} color="#2B211E" />
                </Pressable>
              </View>

              <View className="flex-row gap-2">
                <Pressable
                  onPress={() => {
                    setSelectedMapProj(null)
                    handleProjectPress(selectedMapProj)
                  }}
                  className="flex-1 bg-primary rounded-xl py-2.5 items-center active:bg-primary-hover"
                >
                  <Text className="font-display font-bold text-xs text-white">
                    Xem chi tiết
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => handleOpenMap(selectedMapProj.location)}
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
      ) : activeTab === 'single' ? (
        <FlatList
          key="apartment-list"
          data={filtered}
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
                onAction={resetFilters}
              />
            </View>
          }
        />
      ) : (
        <FlatList
          key="project-list"
          data={filteredProjects}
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
              onPress={() => handleProjectPress(item)}
            />
          )}
          ListEmptyComponent={
            <View className="py-10">
              <EmptyState
                title="Không tìm thấy dự án"
                message="Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm để tìm dự án phù hợp khác."
                actionLabel="Xóa bộ lọc"
                onAction={resetFilters}
              />
            </View>
          }
        />
      )}
    </Screen>
  )
}
