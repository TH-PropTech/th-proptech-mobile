import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import type { PropertySummary } from '@/domain/types'
import { ExploreScreen } from './explore-screen'

const sampleProperty: PropertySummary = {
  id: 'prop-1',
  title: 'Căn hộ Landmark 81',
  projectName: 'Vinhomes Central Park',
  location: 'Bình Thạnh',
  city: 'TP.HCM',
  priceMonthly: 18,
  area: 65,
  bedrooms: 2,
  bathrooms: 1,
  status: 'available',
  verified: true,
  image: 'https://example.com/img.jpg',
  amenities: ['pool'],
}

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Alert: { alert: vi.fn() },
  FlatList: (props: {
    data: unknown[]
    renderItem: (info: { item: unknown }) => ReactNode
    contentContainerStyle?: unknown
    onEndReached?: () => void
    onEndReachedThreshold?: number
    ListFooterComponent?: ReactNode
    ListEmptyComponent?: ReactNode
  }) =>
    createElement(
      'FlatList',
      {
        contentContainerStyle: props.contentContainerStyle,
        onEndReached: props.onEndReached,
        onEndReachedThreshold: props.onEndReachedThreshold,
      },
      props.data.length === 0
        ? props.ListEmptyComponent
        : props.data.map((item, idx) =>
            createElement('Item', { key: idx }, props.renderItem({ item }))
          ),
      props.ListFooterComponent
    ),
  Pressable: 'Pressable',
  RefreshControl: 'RefreshControl',
  Text: 'Text',
  View: 'View',
}))

vi.mock('expo-router', () => ({
  router: { push: vi.fn() },
}))

vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))

vi.mock('@/shared/ui/screen', () => ({
  Screen: ({ children }: { children: ReactNode }) =>
    createElement('Screen', null, children),
}))

vi.mock('@/shared/ui/empty-state', () => ({
  EmptyState: 'EmptyState',
}))

vi.mock('@/features/properties/listing-card-skeleton', () => ({
  ListingCardSkeletonList: 'ListingCardSkeletonList',
}))

vi.mock('@/features/properties/property-card', () => ({
  PropertyCard: 'PropertyCard',
}))

vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({ authenticated: true }),
}))

const matched = vi.hoisted(() => ({ ids: new Set<string>() }))
vi.mock('@/features/ai-recommendation', () => ({
  useMatchedApartmentIds: () => matched.ids,
}))

vi.mock('./components/filter-section', () => ({
  FilterSection: 'FilterSection',
}))

const mockState = {
  query: '',
  setQuery: vi.fn(),
  triggerSearch: vi.fn(),
  showFilters: false,
  setShowFilters: vi.fn(),
  onlyAvailable: false,
  setOnlyAvailable: vi.fn(),
  selectedCity: undefined,
  setSelectedCity: vi.fn(),
  maxPrice: undefined,
  setMaxPrice: vi.fn(),
  selectedBeds: undefined,
  setSelectedBeds: vi.fn(),
  selectedAmenities: [],
  setSelectedAmenities: vi.fn(),
  resetFilters: vi.fn(),
  filtered: [sampleProperty],
  allProperties: [sampleProperty],
  loadingProperties: false,
  loadingMore: false,
  hasMore: true,
  page: 1,
  error: null as string | null,
  refreshing: false,
  refresh: vi.fn(),
  retry: vi.fn(),
  loadMore: vi.fn(),
}

vi.mock('./use-explore-state', () => ({
  useExploreState: () => mockState,
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('ExploreScreen', () => {
  it('marks recommended apartments with isMatch [uc_search_apartment]', () => {
    matched.ids = new Set(['prop-1'])
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(createElement(ExploreScreen))
    })
    const card = renderer.root.findByType('PropertyCard' as never)
    expect(card.props.isMatch).toBe(true)
  })

  it('shows no badge when recommendations are unavailable', () => {
    matched.ids = new Set()
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(createElement(ExploreScreen))
    })
    const card = renderer.root.findByType('PropertyCard' as never)
    expect(card.props.isMatch).toBe(false)
  })

  it('does not pass compare checkbox props to PropertyCard', () => {
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(createElement(ExploreScreen))
    })

    const cards = renderer.root.findAllByType('PropertyCard' as never)
    expect(cards).toHaveLength(1)
    const card = cards[0]
    if (!card) throw new Error('Expected PropertyCard')
    expect(card.props.showCompareCheckbox).toBeUndefined()
    expect(card.props.isSelected).toBeUndefined()
    expect(card.props.onToggleCompare).toBeUndefined()

    const flatList = renderer.root.findByType('FlatList' as never)
    expect(flatList.props.contentContainerStyle).toMatchObject({
      paddingBottom: 112,
    })

    const allTexts = renderer.root
      .findAllByType('Text' as never)
      .map(t => String(t.props.children))
    expect(allTexts).not.toContain('So sánh ngay')
    expect(flatList.props.onEndReached).toBe(mockState.loadMore)
    expect(flatList.props.onEndReachedThreshold).toBe(0.4)
  })

  it('renders footer spinner when loadingMore is true', () => {
    mockState.loadingMore = true
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(createElement(ExploreScreen))
    })

    const spinners = renderer.root.findAllByType('ActivityIndicator' as never)
    expect(spinners.length).toBeGreaterThanOrEqual(1)
    mockState.loadingMore = false
  })

  it('renders error EmptyState with retry action when error is set', () => {
    mockState.filtered = []
    mockState.error = 'Mất kết nối mạng'
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(createElement(ExploreScreen))
    })

    const empty = renderer.root.findByType('EmptyState' as never)
    expect(empty.props.title).toBe('Không thể tải danh sách căn hộ')
    expect(empty.props.message).toBe('Mất kết nối mạng')
    expect(empty.props.actionLabel).toBe('Thử lại')
    expect(empty.props.onAction).toBe(mockState.retry)

    mockState.filtered = [sampleProperty]
    mockState.error = null
  })
})
