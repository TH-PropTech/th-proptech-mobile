import { useState, useEffect, useCallback } from 'react'
import { Alert, Linking, Platform } from 'react-native'
import { mobileRepository } from '@/data/repository'
import { filterProperties } from '@/domain/property-filter'
import type {
  PropertyDetail,
  ProjectDetail,
  PropertyFilters,
  BuildingDetail,
} from '@/domain/types'

export interface UseExploreStateResult {
  allProperties: PropertyDetail[]
  allProjects: ProjectDetail[]
  filtered: PropertyDetail[]
  filteredProjects: ProjectDetail[]
  activeTab: 'single' | 'project'
  setActiveTab: React.Dispatch<React.SetStateAction<'single' | 'project'>>
  viewMode: 'list' | 'map'
  setViewMode: React.Dispatch<React.SetStateAction<'list' | 'map'>>
  selectedMapProp: PropertyDetail | null
  setSelectedMapProp: React.Dispatch<
    React.SetStateAction<PropertyDetail | null>
  >
  selectedMapProj: ProjectDetail | null
  setSelectedMapProj: React.Dispatch<React.SetStateAction<ProjectDetail | null>>
  query: string
  setQuery: React.Dispatch<React.SetStateAction<string>>
  selectedCity: string | undefined
  setSelectedCity: React.Dispatch<React.SetStateAction<string | undefined>>
  maxPrice: number | undefined
  setMaxPrice: React.Dispatch<React.SetStateAction<number | undefined>>
  selectedBeds: number | undefined
  setSelectedBeds: React.Dispatch<React.SetStateAction<number | undefined>>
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
  handleProjectPress: (project: ProjectDetail) => void
  handleOpenMap: (address: string) => void
  selectedProjectId: string | null
  setSelectedProjectId: React.Dispatch<React.SetStateAction<string | null>>
  selectedBuildingId: string | null
  setSelectedBuildingId: React.Dispatch<React.SetStateAction<string | null>>
  buildings: BuildingDetail[]
  isLoadingBuildings: boolean
}

export function useExploreState(): UseExploreStateResult {
  const [allProperties, setAllProperties] = useState<PropertyDetail[]>([])
  const [allProjects, setAllProjects] = useState<ProjectDetail[]>([])
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(
    null
  )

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

  // ── Drill-down State for Projects / Buildings ──
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null
  )
  const [buildings, setBuildings] = useState<BuildingDetail[]>([])
  const [isLoadingBuildings, setIsLoadingBuildings] = useState(false)

  useEffect(() => {
    if (!selectedProjectId) {
      setBuildings([])
      return
    }
    let active = true
    setIsLoadingBuildings(true)
    mobileRepository
      .listBuildings(selectedProjectId)
      .then(data => {
        if (active && data) {
          setBuildings(data)
        }
      })
      .catch(err => {
        // eslint-disable-next-line no-console
        console.warn('Failed to fetch buildings on mobile:', err)
      })
      .finally(() => {
        if (active) setIsLoadingBuildings(false)
      })
    return (): void => {
      active = false
    }
  }, [selectedProjectId])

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
    let result = filterProperties(allProperties, filters) as PropertyDetail[]
    if (selectedBuildingId) {
      result = result.filter(prop => prop.buildingId === selectedBuildingId)
    }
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
    selectedBuildingId,
  ])

  const resetFilters = useCallback((): void => {
    setQuery('')
    setSelectedCity(undefined)
    setMaxPrice(undefined)
    setSelectedBeds(undefined)
    setOnlyAvailable(true)
    setSelectedProjectId(null)
    setSelectedBuildingId(null)
  }, [])

  const handleProjectPress = useCallback((project: ProjectDetail): void => {
    setSelectedProjectId(project.id)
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
    allProjects,
    filtered,
    filteredProjects,
    activeTab,
    setActiveTab,
    viewMode,
    setViewMode,
    selectedMapProp,
    setSelectedMapProp,
    selectedMapProj,
    setSelectedMapProj,
    query,
    setQuery,
    selectedCity,
    setSelectedCity,
    maxPrice,
    setMaxPrice,
    selectedBeds,
    setSelectedBeds,
    onlyAvailable,
    setOnlyAvailable,
    showFilters,
    setShowFilters,
    mapRegion,
    setMapRegion,
    resetFilters,
    handleProjectPress,
    handleOpenMap,
    selectedProjectId,
    setSelectedProjectId,
    selectedBuildingId,
    setSelectedBuildingId,
    buildings,
    isLoadingBuildings,
  }
}
