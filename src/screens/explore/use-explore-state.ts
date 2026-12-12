import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { mobileRepository } from '@/data/repository'
import { filterProperties } from '@/domain/property-filter'
import type { PropertyDetail, PropertyFilters } from '@/domain/types'

export const EXPLORE_LIST_PAGE_LIMIT = 15

function parsePositiveInt(value?: string): number | undefined {
  if (!value) return undefined
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined
}

function computeHasMore(
  loadedCount: number,
  pageSize: number,
  total: number | null,
  lastBatchLength: number
): boolean {
  if (total !== null) {
    return loadedCount < total
  }
  return lastBatchLength === pageSize
}

function mergeUniqueById(
  existing: PropertyDetail[],
  incoming: PropertyDetail[]
): PropertyDetail[] {
  const seen = new Set(existing.map(item => item.id))
  const merged = [...existing]
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id)
      merged.push(item)
    }
  }
  return merged
}

export interface UseExploreStateResult {
  allProperties: PropertyDetail[]
  loadingProperties: boolean
  loadingMore: boolean
  hasMore: boolean
  page: number
  error: string | null
  refreshing: boolean
  refresh: () => void
  retry: () => void
  loadMore: () => void
  filtered: PropertyDetail[]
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
  resetFilters: () => void
}

export function useExploreState(): UseExploreStateResult {
  const [allProperties, setAllProperties] = useState<PropertyDetail[]>([])
  const [loadingProperties, setLoadingProperties] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const requestVersionRef = useRef(0)
  const loadingMoreRef = useRef(false)
  const allPropertiesRef = useRef<PropertyDetail[]>([])
  const updateAllProperties = useCallback((next: PropertyDetail[]): void => {
    allPropertiesRef.current = next
    setAllProperties(next)
  }, [])

  const params = useLocalSearchParams<{
    city?: string
    maxPrice?: string
    beds?: string
    showFilters?: string
  }>()

  // Filter states
  const [query, setQuery] = useState('')
  const [selectedCity, setSelectedCity] = useState<string | undefined>(
    () => params.city || undefined
  )
  const [maxPrice, setMaxPrice] = useState<number | undefined>(() =>
    parsePositiveInt(params.maxPrice)
  )
  const [selectedBeds, setSelectedBeds] = useState<number | undefined>(() =>
    parsePositiveInt(params.beds)
  )
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([])
  const [onlyAvailable, setOnlyAvailable] = useState(true)
  const [showFilters, setShowFilters] = useState(
    () => params.showFilters === '1'
  )

  useEffect(() => {
    const hasFilterPreset =
      Boolean(params.city) || Boolean(params.maxPrice) || Boolean(params.beds)

    if (hasFilterPreset) {
      setSelectedCity(params.city || undefined)
      setMaxPrice(parsePositiveInt(params.maxPrice))
      setSelectedBeds(parsePositiveInt(params.beds))
    }

    if (params.showFilters === '1') {
      setShowFilters(true)
    }
  }, [params.city, params.maxPrice, params.beds, params.showFilters])

  const triggerSearch = useCallback((): void => {
    setDebouncedQuery(query)
  }, [query])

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

  const currentFilters = useMemo<PropertyFilters>(
    () => ({
      query: debouncedQuery || undefined,
      city: selectedCity,
      maxPrice,
      bedrooms: selectedBeds,
      onlyAvailable,
      amenities: selectedAmenities,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      debouncedQuery,
      selectedCity,
      maxPrice,
      selectedBeds,
      onlyAvailable,
      amenitiesKey,
    ]
  )

  // Load page 1 reactively when filters or reloadKey change
  useEffect(() => {
    const currentVersion = ++requestVersionRef.current
    const initialLimit = EXPLORE_LIST_PAGE_LIMIT

    loadingMoreRef.current = false
    setLoadingMore(false)
    setPage(1)
    setHasMore(true)
    setError(null)
    setLoadingProperties(true)

    mobileRepository
      .listPropertiesPage(currentFilters, { page: 1, limit: initialLimit })
      .then(({ items, total }) => {
        if (requestVersionRef.current !== currentVersion) return
        updateAllProperties(items)
        setPage(1)
        setHasMore(
          computeHasMore(items.length, initialLimit, total, items.length)
        )
      })
      .catch(err => {
        if (requestVersionRef.current !== currentVersion) return
        updateAllProperties([])
        setHasMore(false)
        setError(
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách căn hộ. Vui lòng thử lại.'
        )
      })
      .finally(() => {
        if (requestVersionRef.current !== currentVersion) return
        setLoadingProperties(false)
        setRefreshing(false)
      })

    return (): void => {
      requestVersionRef.current += 1
    }
  }, [currentFilters, reloadKey, updateAllProperties])

  const loadMore = useCallback((): void => {
    if (
      loadingProperties ||
      loadingMoreRef.current ||
      !hasMore ||
      error !== null
    ) {
      return
    }
    const currentVersion = requestVersionRef.current
    const nextPage = page + 1
    loadingMoreRef.current = true
    setLoadingMore(true)

    mobileRepository
      .listPropertiesPage(currentFilters, {
        page: nextPage,
        limit: EXPLORE_LIST_PAGE_LIMIT,
      })
      .then(({ items, total }) => {
        if (requestVersionRef.current !== currentVersion) return
        const merged = mergeUniqueById(allPropertiesRef.current, items)
        updateAllProperties(merged)
        setPage(nextPage)
        setHasMore(
          computeHasMore(
            merged.length,
            EXPLORE_LIST_PAGE_LIMIT,
            total,
            items.length
          )
        )
      })
      .catch(() => {
        // Keep already loaded items on loadMore failure so user can scroll again to retry
      })
      .finally(() => {
        if (requestVersionRef.current === currentVersion) {
          loadingMoreRef.current = false
          setLoadingMore(false)
        }
      })
  }, [
    loadingProperties,
    hasMore,
    error,
    page,
    currentFilters,
    updateAllProperties,
  ])

  /** Vuốt xuống: tải lại theo bộ lọc hiện tại, giữ danh sách cũ trong lúc chờ. */
  const refresh = useCallback((): void => {
    setError(null)
    setRefreshing(true)
    setReloadKey(key => key + 1)
  }, [])

  const retry = useCallback((): void => {
    setError(null)
    setReloadKey(key => key + 1)
  }, [])

  // Tính ngay trong lúc render (không qua effect) để không nháy "không tìm thấy" một khung hình sau khi tải xong.
  const filtered = useMemo(() => {
    const filters: PropertyFilters = {
      query: query || undefined,
      city: selectedCity,
      maxPrice,
      bedrooms: selectedBeds,
      onlyAvailable,
      amenities: selectedAmenities,
    }
    return filterProperties(allProperties, filters) as PropertyDetail[]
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

  return {
    allProperties,
    loadingProperties,
    loadingMore,
    hasMore,
    page,
    error,
    refreshing,
    refresh,
    retry,
    loadMore,
    filtered,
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
    resetFilters,
  }
}
