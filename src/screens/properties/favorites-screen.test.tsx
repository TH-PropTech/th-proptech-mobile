import { createElement, type ReactNode } from 'react'
import { act, create } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Alert } from 'react-native'
import type { PropertyDetail } from '@/domain/types'
import { FavoritesScreen } from './favorites-screen'

const mocks = vi.hoisted(() => ({
  listProperties: vi.fn(),
  favorites: ['prop-1', 'prop-2'],
  showToast: vi.fn(),
  refreshFavorites: vi.fn(),
  clearFavorites: vi.fn(),
  routerBack: vi.fn(),
  routerPush: vi.fn(),
  routerReplace: vi.fn(),
}))

vi.mock('@/data/repository', () => ({
  mobileRepository: {
    listProperties: mocks.listProperties,
  },
}))

vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({
    favorites: mocks.favorites,
    showToast: mocks.showToast,
    refreshFavorites: mocks.refreshFavorites,
    clearFavorites: mocks.clearFavorites,
  }),
}))

vi.mock('expo-router', () => ({
  router: {
    back: mocks.routerBack,
    push: mocks.routerPush,
    replace: mocks.routerReplace,
  },
}))

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

vi.mock('@/shared/ui/screen', () => ({
  Screen: ({ children }: { children: ReactNode }) =>
    createElement('Screen', null, children),
}))

vi.mock('@/shared/ui/empty-state', () => ({
  EmptyState: ({ title, message }: { title: string; message: string }) =>
    createElement('EmptyState', null, title, ' - ', message),
}))

vi.mock('@/features/properties/property-card', () => ({
  PropertyCard: ({ property }: { property: PropertyDetail }) =>
    createElement(
      'PropertyCard',
      { testID: `card-${property.id}` },
      property.title
    ),
}))

vi.mock('./components/compare-modal', () => ({
  CompareModal: () => createElement('CompareModal', null),
}))

vi.mock('@expo/vector-icons', () => ({
  Ionicons: () => createElement('Ionicons', null),
}))

vi.mock('react-native', () => {
  return {
    Alert: {
      alert: vi.fn(),
    },
    Pressable: ({
      children,
      onPress,
      accessibilityLabel,
    }: {
      children: ReactNode | ((state: { pressed: boolean }) => ReactNode)
      onPress?: () => void
      accessibilityLabel?: string
    }) =>
      createElement(
        'Pressable',
        { onPress, accessibilityLabel },
        typeof children === 'function' ? children({ pressed: false }) : children
      ),
    Text: ({ children }: { children: ReactNode }) =>
      createElement('Text', null, children),
    View: ({ children }: { children: ReactNode }) =>
      createElement('View', null, children),
    RefreshControl: (props: { refreshing: boolean; onRefresh: () => void }) =>
      createElement('RefreshControl', props),
    ScrollView: ({
      children,
      refreshControl,
    }: {
      children: ReactNode
      refreshControl?: ReactNode
    }) => createElement('ScrollView', null, refreshControl, children),
    FlatList: (props: {
      data: unknown[]
      renderItem: (info: { item: unknown }) => ReactNode
      refreshControl?: ReactNode
      ListHeaderComponent?: ReactNode
    }) =>
      createElement(
        'FlatList',
        null,
        props.refreshControl,
        props.ListHeaderComponent,
        props.data.map((item, index) =>
          createElement('Item', { key: index }, props.renderItem({ item }))
        )
      ),
  }
})
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const mockProperties: PropertyDetail[] = [
  {
    id: 'prop-1',
    title: 'Căn hộ Landmark 81',
    projectName: 'Vinhomes Central Park',
    location: 'Bình Thạnh, TP.HCM',
    city: 'TP.HCM',
    priceMonthly: 25000000,
    area: 75,
    bedrooms: 2,
    bathrooms: 2,
    status: 'available',
    verified: true,
    image: 'https://example.com/prop1.jpg',
    amenities: ['pool', 'gym'],
    category: 'apartment',
    description: 'Căn hộ cao cấp view sông',
    address: '720A Điện Biên Phủ',
    direction: 'Đông Nam',
    balconyDirection: 'Đông Nam',
    furniture: 'Đầy đủ',
    moveInTime: 'Ngay lập tức',
    electricity: 'Giá nhà nước',
    water: 'Giá nhà nước',
    internet: 'Miễn phí',
    gallery: [],
    rentalAvailabilityStatus: 'available',
  },
  {
    id: 'prop-2',
    title: 'Căn hộ Masteri Thảo Điền',
    projectName: 'Masteri Thảo Điền',
    location: 'Quận 2, TP.HCM',
    city: 'TP.HCM',
    priceMonthly: 18000000,
    area: 68,
    bedrooms: 2,
    bathrooms: 2,
    status: 'pending',
    verified: true,
    image: 'https://example.com/prop2.jpg',
    amenities: ['pool', 'gym'],
    category: 'apartment',
    description: 'Gần ga Metro',
    address: '159 Xa lộ Hà Nội',
    direction: 'Tây Bắc',
    balconyDirection: 'Tây Bắc',
    furniture: 'Cơ bản',
    moveInTime: 'Sau 1 tuần',
    electricity: 'Giá nhà nước',
    water: 'Giá nhà nước',
    internet: 'Tự lắp',
    gallery: [],
    rentalAvailabilityStatus: 'reserved',
  },
  {
    id: 'prop-3',
    title: 'Căn hộ Sunrise City',
    projectName: 'Sunrise City',
    location: 'Quận 7, TP.HCM',
    city: 'TP.HCM',
    priceMonthly: 16000000,
    area: 65,
    bedrooms: 1,
    bathrooms: 1,
    status: 'available',
    verified: true,
    image: 'https://example.com/prop3.jpg',
    amenities: ['pool'],
    category: 'apartment',
    description: 'Đối diện Lotte Mart',
    address: '23 Nguyễn Hữu Thọ',
    direction: 'Nam',
    balconyDirection: 'Nam',
    furniture: 'Đầy đủ',
    moveInTime: 'Ngay lập tức',
    electricity: 'Giá nhà nước',
    water: 'Giá nhà nước',
    internet: 'Miễn phí',
    gallery: [],
    rentalAvailabilityStatus: 'available',
  },
]

describe('FavoritesScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.favorites = ['prop-1', 'prop-2']
    mocks.listProperties.mockResolvedValue(mockProperties)
  })

  it('renders favorite properties and status warning for non-available apartments', async () => {
    let renderer!: ReturnType<typeof create>
    await act(async () => {
      renderer = create(createElement(FavoritesScreen))
    })

    const textNodes = renderer.root.findAllByType('Text' as never)
    const texts = textNodes.map(node => [].concat(node.props.children).join(''))

    // Title should show count
    expect(texts.some(t => t.includes('Căn hộ đã lưu (2)'))).toBe(true)

    // PropertyCard items rendered
    const cards = renderer.root.findAllByType('PropertyCard' as never)
    expect(cards.length).toBe(2)

    // Warning note for 1 non-available apartment (prop-2 has status: 'pending')
    expect(
      texts.some(t => t.includes('Có 1 căn hộ đã thay đổi trạng thái'))
    ).toBe(true)
  })

  it('renders EmptyState when user has no favorites', async () => {
    mocks.favorites = []
    let renderer!: ReturnType<typeof create>
    await act(async () => {
      renderer = create(createElement(FavoritesScreen))
    })

    const emptyStates = renderer.root.findAllByType('EmptyState' as never)
    expect(emptyStates.length).toBe(1)
  })

  it('supports pull-to-refresh from the empty state', async () => {
    mocks.favorites = []
    let renderer!: ReturnType<typeof create>
    await act(async () => {
      renderer = create(createElement(FavoritesScreen))
    })

    const refreshControl = renderer.root.findByType('RefreshControl' as never)
    await act(async () => {
      refreshControl.props.onRefresh()
    })

    expect(mocks.refreshFavorites).toHaveBeenCalledTimes(1)
    expect(mocks.listProperties).toHaveBeenCalledTimes(2)
  })

  it('triggers pull-to-refresh and reloads properties and cloud favorites', async () => {
    let renderer!: ReturnType<typeof create>
    await act(async () => {
      renderer = create(createElement(FavoritesScreen))
    })

    const refreshControl = renderer.root.findByType('RefreshControl' as never)
    expect(refreshControl).toBeDefined()

    await act(async () => {
      refreshControl.props.onRefresh()
    })

    expect(mocks.listProperties).toHaveBeenCalledTimes(2)
    expect(mocks.refreshFavorites).toHaveBeenCalledTimes(1)
  })

  it('confirms and performs batch clear on "Xóa tất cả" click', async () => {
    let renderer!: ReturnType<typeof create>
    await act(async () => {
      renderer = create(createElement(FavoritesScreen))
    })

    const clearButton = renderer.root
      .findAllByType('Pressable' as never)
      .find(p => p.props.accessibilityLabel === 'Xóa tất cả')

    expect(clearButton).toBeDefined()

    act(() => {
      clearButton!.props.onPress()
    })

    expect(Alert.alert).toHaveBeenCalledWith(
      'Xóa danh sách yêu thích',
      'Bạn có chắc chắn muốn xóa toàn bộ căn hộ khỏi danh sách đã lưu?',
      expect.any(Array)
    )

    // Simulate clicking "Xóa tất cả" in the alert
    const alertCalls = vi.mocked(Alert.alert).mock.calls
    const alertButtons = (alertCalls[0]?.[2] ?? []) as {
      text: string
      onPress?: () => void
    }[]
    const confirmAction = alertButtons.find(b => b.text === 'Xóa tất cả')
    expect(confirmAction).toBeDefined()

    await act(async () => {
      confirmAction!.onPress?.()
    })

    expect(mocks.clearFavorites).toHaveBeenCalledTimes(1)
    expect(mocks.showToast).toHaveBeenCalledWith(
      'Đã xóa toàn bộ danh sách yêu thích',
      'info'
    )
  })
})
