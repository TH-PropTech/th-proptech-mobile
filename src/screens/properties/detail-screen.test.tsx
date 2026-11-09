import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PropertyDetail, UserProfile } from '@/domain/types'
import { getAvailabilityBadge } from '@/features/properties/availability-badge'
import { DetailScreen } from './detail-screen'
import { PropertyP1Features } from './components/property-p1-features'

const mocks = vi.hoisted(() => ({
  getProperty: vi.fn(),
  useApp: vi.fn(),
  routerPush: vi.fn(),
}))

vi.mock('@/data/repository', () => ({
  mobileRepository: {
    getProperty: mocks.getProperty,
  },
}))

vi.mock('@/hooks/use-app', () => ({
  useApp: () => mocks.useApp(),
}))

vi.mock('expo-router', () => ({
  router: {
    push: mocks.routerPush,
    back: vi.fn(),
    replace: vi.fn(),
  },
}))

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 20, bottom: 20, left: 0, right: 0 }),
}))

vi.mock('react-native', () => ({
  Text: 'Text',
  Pressable: 'Pressable',
  View: 'View',
  ScrollView: 'ScrollView',
  FlatList: 'FlatList',
  Image: 'Image',
  ActivityIndicator: 'ActivityIndicator',
  Platform: { select: vi.fn(obj => obj.default) },
  Linking: { canOpenURL: vi.fn().mockResolvedValue(true), openURL: vi.fn() },
  useWindowDimensions: () => ({ width: 360, height: 740 }),
}))

vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/config/theme', () => ({
  themeColors: {
    primary: '#c65a3a',
    onPrimary: '#ffffff',
    muted: '#888888',
    fg: '#2b211e',
    border: '#e0e0e0',
    surface: '#ffffff',
    surfaceMuted: '#f5f5f5',
  },
}))

vi.mock('@/shared/ui/screen', () => ({
  Screen: ({ children }: { children: ReactNode }) =>
    createElement('Screen', null, children),
}))
vi.mock('@/shared/ui/skeleton', () => ({
  Skeleton: () => null,
}))
vi.mock('./property-analytics', () => ({ PropertyAnalytics: () => null }))
vi.mock('./components/property-reviews', () => ({
  PropertyReviews: () => null,
}))
vi.mock('./components/property-specifications', () => ({
  PropertySpecifications: () => null,
}))
vi.mock('./components/landlord-chat-modal', () => ({
  LandlordChatModal: () => null,
}))
vi.mock('./components/gallery-lightbox-modal', () => ({
  GalleryLightboxModal: () => null,
}))
vi.mock('@/features/safety-reports/components/ReportFormModal', () => ({
  ReportFormModal: () => null,
}))
vi.mock('@/features/viewing-notes/components/ViewingNoteSheet', () => ({
  ViewingNoteSheet: () => null,
}))
vi.mock(
  '@/features/rental-application/components/RentalApplicationSheet',
  () => ({
    RentalApplicationSheet: () => null,
  })
)
vi.mock('@/features/listing-freshness/components/FreshnessCard', () => ({
  FreshnessCard: () => null,
}))
vi.mock('@/features/price-benchmark/components/PriceBenchmarkCard', () => ({
  PriceBenchmarkCard: () => null,
}))
vi.mock('@/features/listing-quality/components/ListingQualitySection', () => ({
  ListingQualitySection: () => null,
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const createProperty = (
  status: NonNullable<PropertyDetail['rentalAvailabilityStatus']>,
  extra: Partial<PropertyDetail> = {}
): PropertyDetail => ({
  id: 'apt-1',
  title: 'Apartment',
  projectName: '',
  location: '',
  city: '',
  priceMonthly: 12,
  area: 60,
  bedrooms: 2,
  bathrooms: 1,
  status: 'available',
  verified: true,
  image: '',
  amenities: [],
  category: 'apartment',
  description: '',
  address: '',
  direction: '',
  balconyDirection: '',
  furniture: '',
  moveInTime: '',
  electricity: '',
  water: '',
  internet: '',
  gallery: [],
  rentalAvailabilityStatus: status,
  landlord: {
    id: 'owner-1',
    fullName: 'Owner',
    email: 'owner@example.com',
    phone: '0900000000',
    avatar: '',
    kycStatus: 'verified',
  },
  ...extra,
})

function textOf(renderer: ReactTestRenderer): string {
  return renderer.root
    .findAllByType('Text' as never)
    .map(node => node.children.join(''))
    .join(' ')
}

describe('getAvailabilityBadge', () => {
  it('maps reservation lifecycle to user-facing tags', () => {
    expect(getAvailabilityBadge(createProperty('reserved'))).toMatchObject({
      label: 'Có người giữ chỗ',
      isApplicationAllowed: false,
    })
    expect(getAvailabilityBadge(createProperty('deposit-paid'))).toMatchObject({
      label: 'Đã đặt cọc',
      isApplicationAllowed: false,
    })
    expect(getAvailabilityBadge(createProperty('rented'))).toMatchObject({
      label: 'Đang cho thuê',
      isApplicationAllowed: false,
    })
    expect(getAvailabilityBadge(createProperty('available'))).toMatchObject({
      label: 'Đang trống',
      isApplicationAllowed: true,
    })
  })
})

describe('DetailScreen bottom pinned bar', () => {
  const tenantUser: UserProfile = {
    id: 'tenant-1',
    fullName: 'Tenant',
    email: 'tenant@example.com',
    phone: '0900000001',
    kycStatus: 'verified',
    roles: ['tenant'],
  }

  const ownerUser: UserProfile = {
    id: 'owner-1',
    fullName: 'Owner',
    email: 'owner@example.com',
    phone: '0900000000',
    kycStatus: 'verified',
    roles: ['tenant', 'landlord'],
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  async function renderDetailScreen(
    prop: PropertyDetail
  ): Promise<ReactTestRenderer> {
    mocks.getProperty.mockResolvedValue(prop)
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(createElement(DetailScreen, { id: prop.id }))
    })
    return renderer
  }

  it('renders "Đăng ký thuê" for tenant who is not the owner, and "Đặt lịch xem" is secondary', async () => {
    mocks.useApp.mockReturnValue({
      favorites: [],
      toggleFavorite: vi.fn(),
      authenticated: true,
      user: tenantUser,
    })

    const renderer = await renderDetailScreen(createProperty('available'))
    const text = textOf(renderer)

    expect(text).toContain('Đăng ký thuê')
    expect(text).not.toContain('Đặt thuê căn hộ')
    expect(text).toContain('Đặt lịch xem')

    // Find the "Đặt lịch xem" button element
    const buttons = renderer.root.findAll(
      node => node.props && node.props.accessibilityRole === 'button'
    )
    const bookingButton = buttons.find(btn =>
      btn
        .findAllByType('Text' as never)
        .some(t => t.children.join('').includes('Đặt lịch xem'))
    )
    expect(bookingButton).toBeDefined()
    expect(bookingButton?.props.className).toContain('border-border') // secondary variant
  })

  it('renders disabled "Chưa nhận hồ sơ" with availability note when property is not available', async () => {
    mocks.useApp.mockReturnValue({
      favorites: [],
      toggleFavorite: vi.fn(),
      authenticated: true,
      user: tenantUser,
    })

    const renderer = await renderDetailScreen(
      createProperty('deposit-paid', { rentalAvailabilityLabel: 'Đã đặt cọc' })
    )
    const text = textOf(renderer)

    expect(text).toContain('Chưa nhận hồ sơ')
    expect(text).toContain('Đã đặt cọc')
    expect(text).not.toContain('Đăng ký thuê')
    expect(text).not.toContain('Không thể đặt thuê')

    // Rental button is disabled
    const rentalButton = renderer.root
      .findAll(node => node.props && node.props.accessibilityRole === 'button')
      .find(btn =>
        btn
          .findAllByType('Text' as never)
          .some(t => t.children.join('').includes('Chưa nhận hồ sơ'))
      )
    expect(rentalButton).toBeDefined()
    expect(rentalButton?.props.accessibilityState?.disabled).toBe(true)
  })

  it('does not render rental action for listing owner, and "Đặt lịch xem" is primary', async () => {
    mocks.useApp.mockReturnValue({
      favorites: [],
      toggleFavorite: vi.fn(),
      authenticated: true,
      user: ownerUser,
    })

    const renderer = await renderDetailScreen(createProperty('available'))
    const text = textOf(renderer)

    expect(text).not.toContain('Đăng ký thuê')
    expect(text).not.toContain('Chưa nhận hồ sơ')
    expect(text).toContain('Đặt lịch xem')

    const bookingButton = renderer.root
      .findAll(node => node.props && node.props.accessibilityRole === 'button')
      .find(btn =>
        btn
          .findAllByType('Text' as never)
          .some(t => t.children.join('').includes('Đặt lịch xem'))
      )
    expect(bookingButton).toBeDefined()
    expect(bookingButton?.props.className).toContain('bg-primary') // primary variant
  })

  it('does not render rental action when unauthenticated or not tenant, and "Đặt lịch xem" is primary', async () => {
    mocks.useApp.mockReturnValue({
      favorites: [],
      toggleFavorite: vi.fn(),
      authenticated: false,
      user: {} as UserProfile,
    })

    const renderer = await renderDetailScreen(createProperty('available'))
    const text = textOf(renderer)

    expect(text).not.toContain('Đăng ký thuê')
    expect(text).not.toContain('Chưa nhận hồ sơ')
    expect(text).toContain('Đặt lịch xem')

    const bookingButton = renderer.root
      .findAll(node => node.props && node.props.accessibilityRole === 'button')
      .find(btn =>
        btn
          .findAllByType('Text' as never)
          .some(t => t.children.join('').includes('Đặt lịch xem'))
      )
    expect(bookingButton?.props.className).toContain('bg-primary')
  })

  it('renders VR button as icon only when property has 360 images', async () => {
    mocks.useApp.mockReturnValue({
      favorites: [],
      toggleFavorite: vi.fn(),
      authenticated: true,
      user: tenantUser,
    })

    const renderer = await renderDetailScreen(
      createProperty('available', {
        images360: ['https://example.com/360.jpg'],
      })
    )

    // VR button has accessibilityLabel "Xem VR" but no visible text "Xem VR" in bottom bar
    const vrButton = renderer.root
      .findAll(node => node.props && node.props.accessibilityLabel === 'Xem VR')
      .find(btn => btn.props.className?.includes('48px'))

    expect(vrButton).toBeDefined()
    // It should NOT contain a Text child with "Xem VR"
    const vrTexts = vrButton?.findAllByType('Text' as never) ?? []
    expect(vrTexts.length).toBe(0)
  })
})

describe('PropertyP1Features', () => {
  it('does not render any rental application button', () => {
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(
        createElement(PropertyP1Features, {
          property: createProperty('available'),
          authenticated: true,
          user: { id: 'tenant-1', roles: ['tenant'] } as UserProfile,
        })
      )
    })

    const text = textOf(renderer)
    expect(text).not.toContain('Đăng ký thuê')
    expect(text).not.toContain('Đặt thuê căn hộ')
    expect(text).not.toContain('Chưa nhận hồ sơ')
  })
})
