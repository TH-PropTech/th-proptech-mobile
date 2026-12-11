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
  }) =>
    createElement(
      'FlatList',
      { contentContainerStyle: props.contentContainerStyle },
      props.data.map((item, idx) =>
        createElement('Item', { key: idx }, props.renderItem({ item }))
      )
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

vi.mock('./components/filter-section', () => ({
  FilterSection: 'FilterSection',
}))

vi.mock('./components/map-popups', () => ({
  PropertyPopup: 'PropertyPopup',
}))

vi.mock('./components/explore-map-view', () => ({
  ExploreMapView: 'ExploreMapView',
}))

vi.mock('./use-explore-state', () => ({
  useExploreState: () => ({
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
    viewMode: 'list',
    setViewMode: vi.fn(),
    mapRegion: {
      latitude: 10.77,
      longitude: 106.7,
      latitudeDelta: 0.1,
      longitudeDelta: 0.1,
    },
    setMapRegion: vi.fn(),
    filtered: [sampleProperty],
    allProperties: [sampleProperty],
    loadingProperties: false,
    refreshing: false,
    refresh: vi.fn(),
    selectedMapProp: null,
    setSelectedMapProp: vi.fn(),
    handleOpenMap: vi.fn(),
  }),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('ExploreScreen', () => {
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
      paddingBottom: 40,
    })

    const allTexts = renderer.root
      .findAllByType('Text' as never)
      .map(t => String(t.props.children))
    expect(allTexts).not.toContain('So sánh ngay')
  })
})
