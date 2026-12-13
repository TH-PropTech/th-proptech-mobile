import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import type { PropertySummary } from '@/domain/types'
import { PropertyCard } from './property-card'

vi.mock('react-native', () => ({
  Image: 'Image',
  Pressable: 'Pressable',
  Text: 'Text',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/ui/badge', () => ({ Badge: 'Badge' }))
vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({ favorites: [], toggleFavorite: vi.fn() }),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const base: PropertySummary = {
  id: 'p-1',
  title: 'Căn hộ test 281001',
  projectName: '',
  location: 'Bình Thạnh',
  city: 'TP.HCM',
  priceMonthly: 0.5,
  area: 10,
  bedrooms: 1,
  bathrooms: 1,
  status: 'available',
  verified: true,
  image: 'img',
  amenities: [],
}

function badgeText(property: PropertySummary): string {
  let renderer!: ReactTestRenderer
  act(() => {
    renderer = create(
      createElement(PropertyCard, { property, onPress: vi.fn() })
    )
  })
  const badge = renderer.root.findByType('Badge' as never)
  return String(badge.props.children)
}

describe('PropertyCard availability badge', () => {
  it('shows that someone is holding an approved listing instead of "free"', () => {
    expect(
      badgeText({
        ...base,
        rentalAvailabilityStatus: 'reserved',
        rentalAvailabilityLabel: 'Có người giữ chỗ',
      })
    ).toBe('Có người giữ chỗ')
  })

  it('shows rented and deposit-paid listings as such', () => {
    expect(badgeText({ ...base, rentalAvailabilityStatus: 'rented' })).toBe(
      'Đang cho thuê'
    )
    expect(
      badgeText({ ...base, rentalAvailabilityStatus: 'deposit-paid' })
    ).toBe('Đã đặt cọc')
  })

  it('shows a free listing as free', () => {
    expect(badgeText({ ...base, rentalAvailabilityStatus: 'available' })).toBe(
      'Còn trống'
    )
  })

  it('keeps the listing state for listings that are not approved', () => {
    expect(badgeText({ ...base, status: 'rejected' })).toBe('Bị từ chối')
    expect(badgeText({ ...base, status: 'expired' })).toBe('Hết hạn')
  })
})

describe('PropertyCard match badge [uc_search_apartment]', () => {
  function render(isMatch?: boolean): ReactTestRenderer {
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(
        createElement(PropertyCard, {
          property: base,
          onPress: vi.fn(),
          ...(isMatch === undefined ? {} : { isMatch }),
        })
      )
    })
    return renderer
  }
  const texts = (r: ReactTestRenderer): string[] =>
    r.root.findAllByType('Text' as never).map(t => String(t.props.children))

  it('shows Phù hợp với bạn when recommended', () => {
    expect(texts(render(true))).toContain('Phù hợp với bạn')
  })

  it('has no badge by default', () => {
    expect(texts(render())).not.toContain('Phù hợp với bạn')
  })
})
