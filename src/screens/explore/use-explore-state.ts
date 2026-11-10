import { useState, useEffect, useCallback } from 'react'
import { Alert, Linking, Platform } from 'react-native'
import { mobileRepository } from '@/data/repository'
import { filterProperties } from '@/domain/property-filter'
import type { PropertyDetail, PropertyFilters } from '@/domain/types'

export interface UseExploreStateResult {
  allProperties: PropertyDetail[]
  loadingProperties: boolean
  refreshing: boolean
  refresh: () => void
  filtered: PropertyDetail[]
  viewMode: 'list' | 'map'
  setViewMode: React.Dispatch<React.SetStateAction<'list' | 'map'>>
  selectedMapProp: PropertyDetail | null
  setSelectedMapProp: React.Dispatch<
    React.SetStateAction<PropertyDetail | null>
  >
  query: string
  setQuery: React.Dispatch<React.SetStateAction<string>>
  selectedCity: string | undefined
  setSelectedCity: React.Dispatch<React.SetStateAction<string | undefined>>
  maxPrice: number | undefined
  setMaxPrice: React.Dispatch<React.SetStateAction<number | undefined>>
  selectedBeds: number | undefined
  setSelectedBeds: React.Dispatch<React.SetStateAction<number | undefined>>
  selectedAmenities: string[]
  setSelectedAmenities: React.Dispatch<React.SetStateAction<string[]>>
  triggerSearch: () => void
  onlyAvailable: boolean
  setOnlyAvailable: React.Dispatch<React.SetStateAction<boolean>>
  showFilters: boolean
  setShowFilters: React.Dispatch<React.SetStateAction<boolean>>
  mapRegion: {
    latitude: number
    longitude: number
    latitudeDelta: number
    longitudeDelta: number
  }
  setMapRegion: React.Dispatch<
    React.SetStateAction<{
      latitude: number
      longitude: number
      latitudeDelta: number
      longitudeDelta: number
    }>
  >
  resetFilters: () => void
  handleOpenMap: (address: string) => void
}

export function useExploreState(): UseExploreStateResult {
  const [allProperties, setAllProperties] = useState<PropertyDetail[]>([])
  const [loadingProperties, setLoadingProperties] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const [filtered, setFiltered] = useState<PropertyDetail[]>([])

  const [viewMode, setViewMode] = useState<'list' | 'map'>('list')
  const [selectedMapProp, setSelectedMapProp] = useState<PropertyDetail | null>(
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
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([])
  const [onlyAvailable, setOnlyAvailable] = useState(true)
  const [showFilters, setShowFilters] = useState(false)

  const triggerSearch = useCallback((): void => {
    setDebouncedQuery(query)
  }, [query])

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

  const [debouncedQuery, setDebouncedQuery] = useState(query)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query)
    }, 500)
    return (): void => {
      clearTimeout(handler)
    }
  }, [query])

  const amenitiesKey = selectedAmenities.join(',')

  // Load data reactively based on filters
  useEffect(() => {
    const filters: PropertyFilters = {
      query: debouncedQuery || undefined,
      city: selectedCity,
      maxPrice,
      bedrooms: selectedBeds,
      onlyAvailable,
      amenities: selectedAmenities,
    }

    // Bộ lọc đổi giữa chừng thì bỏ kết quả cũ, không để nó ghi đè kết quả mới.
    let stale = false
    setLoadingProperties(true)
    const propertiesLoad = mobileRepository
      .listProperties(filters)
      .then(data => {
        if (!stale) setAllProperties(data)
      })
      .finally(() => {
        if (!stale) setLoadingProperties(false)
      })
    void propertiesLoad.then(() => {
      if (!stale) setRefreshing(false)
    })
    return (): void => {
      stale = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    debouncedQuery,
    selectedCity,
    maxPrice,
    selectedBeds,
    onlyAvailable,
    amenitiesKey,
    reloadKey,
  ])

  /** Vuốt xuống: tải lại theo bộ lọc hiện tại, giữ danh sách cũ trong lúc chờ. */
  const refresh = useCallback((): void => {
    setRefreshing(true)
    setReloadKey(key => key + 1)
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
      amenities: selectedAmenities,
    }
    const result = filterProperties(allProperties, filters) as PropertyDetail[]
    setFiltered(result)
  }, [
    allProperties,
    query,
    selectedCity,
    maxPrice,
    selectedBeds,
    onlyAvailable,
    selectedAmenities,
  ])

  const resetFilters = useCallback((): void => {
    setQuery('')
    setSelectedCity(undefined)
    setMaxPrice(undefined)
    setSelectedBeds(undefined)
    setSelectedAmenities([])
    setOnlyAvailable(true)
  }, [])

  const handleOpenMap = useCallback((address: string): void => {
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
  }, [])

  return {
    allProperties,
    loadingProperties,
    refreshing,
    refresh,
    filtered,
    viewMode,
    setViewMode,
    selectedMapProp,
    setSelectedMapProp,
    query,
    setQuery,
    selectedCity,
    setSelectedCity,
    maxPrice,
    setMaxPrice,
    selectedBeds,
    setSelectedBeds,
    selectedAmenities,
    setSelectedAmenities,
    triggerSearch,
    onlyAvailable,
    setOnlyAvailable,
    showFilters,
    setShowFilters,
    mapRegion,
    setMapRegion,
    resetFilters,
    handleOpenMap,
  }
}
