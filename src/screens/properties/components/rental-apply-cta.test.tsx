import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { RentalApplyCta, canApplyForRental } from './rental-apply-cta'
import type { PropertyDetail, UserProfile } from '@/domain/types'

vi.mock('react-native', () => ({
  Text: 'Text',
  Pressable: 'Pressable',
  View: 'View',
  ActivityIndicator: 'ActivityIndicator',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/config/theme', () => ({
  themeColors: { primary: '#000', muted: '#888' },
}))
vi.mock(
  '@/features/rental-application/components/RentalApplicationSheet',
  () => ({
    RentalApplicationSheet: () => null,
  })
)
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const baseProperty: PropertyDetail = {
  id: 'apt-1',
  title: 'Apartment',
  projectName: '',
  location: '',
  city: '',
  priceMonthly: 10,
  area: 50,
  bedrooms: 1,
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
  rentalAvailabilityStatus: 'available',
  landlord: {
    id: 'landlord-1',
    fullName: 'Landlord',
    email: 'landlord@example.com',
    phone: '0900000000',
    avatar: '',
    kycStatus: 'verified',
  },
}

const tenantUser: UserProfile = {
  id: 'user-tenant-1',
  fullName: 'Tenant User',
  email: 'tenant@example.com',
  phone: '0900000001',
  kycStatus: 'verified',
  roles: ['tenant'],
}

const ownerUser: UserProfile = {
  id: 'landlord-1',
  fullName: 'Landlord User',
  email: 'landlord@example.com',
  phone: '0900000000',
  kycStatus: 'verified',
  roles: ['landlord', 'tenant'],
}

function render(
  props: Parameters<typeof RentalApplyCta>[0]
): ReactTestRenderer {
  let renderer!: ReactTestRenderer
  act(() => {
    renderer = create(createElement(RentalApplyCta, props))
  })
  return renderer
}

function textOf(renderer: ReactTestRenderer): string {
  return renderer.root
    .findAllByType('Text' as never)
    .map(node => node.children.join(''))
    .join(' ')
}

describe('canApplyForRental', () => {
  it('returns true for authenticated tenant who is not the owner', () => {
    expect(canApplyForRental(baseProperty, true, tenantUser)).toBe(true)
  })

  it('returns false when unauthenticated', () => {
    expect(canApplyForRental(baseProperty, false, tenantUser)).toBe(false)
  })

  it('returns false when viewer is the owner of the listing', () => {
    expect(canApplyForRental(baseProperty, true, ownerUser)).toBe(false)
  })

  it('returns false when user does not have tenant role', () => {
    const landlordOnly: UserProfile = {
      id: 'other-landlord',
      fullName: 'Other Landlord',
      email: 'other@example.com',
      phone: '0900000002',
      kycStatus: 'verified',
      roles: ['landlord'],
    }
    expect(canApplyForRental(baseProperty, true, landlordOnly)).toBe(false)
  })

  it('returns false when property or user is missing', () => {
    expect(canApplyForRental(null, true, tenantUser)).toBe(false)
    expect(canApplyForRental(baseProperty, true, null)).toBe(false)
  })
})

describe('RentalApplyCta', () => {
  it('renders null when user cannot apply', () => {
    const renderer = render({
      property: baseProperty,
      authenticated: false,
      user: tenantUser,
    })
    expect(renderer.toJSON()).toBeNull()
  })

  it('renders "Đăng ký thuê" when application is allowed', () => {
    const renderer = render({
      property: baseProperty,
      authenticated: true,
      user: tenantUser,
    })
    const text = textOf(renderer)
    expect(text).toContain('Đăng ký thuê')
    expect(text).not.toContain('Đặt thuê căn hộ')
  })

  it('renders disabled "Chưa nhận hồ sơ" when application is not allowed', () => {
    const lockedProperty: PropertyDetail = {
      ...baseProperty,
      rentalAvailabilityStatus: 'deposit-paid',
    }
    const renderer = render({
      property: lockedProperty,
      authenticated: true,
      user: tenantUser,
    })
    const text = textOf(renderer)
    expect(text).toContain('Chưa nhận hồ sơ')
    expect(text).not.toContain('Đăng ký thuê')
    expect(text).not.toContain('Không thể đặt thuê')
  })
})
