import { describe, expect, it } from 'vitest'
import type { PropertyDetail } from '@/domain/types'
import { getAvailabilityBadge } from '@/features/properties/availability-badge'

const property = (
  status: NonNullable<PropertyDetail['rentalAvailabilityStatus']>
): PropertyDetail => ({
  id: 'apt-1',
  title: 'Apartment',
  projectName: '',
  location: '',
  city: '',
  priceMonthly: 1,
  area: 1,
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
  rentalAvailabilityStatus: status,
})

describe('getAvailabilityBadge', () => {
  it('maps reservation lifecycle to user-facing tags', () => {
    expect(getAvailabilityBadge(property('reserved'))).toMatchObject({
      label: 'Có người giữ chỗ',
      isApplicationAllowed: false,
    })
    expect(getAvailabilityBadge(property('deposit-paid'))).toMatchObject({
      label: 'Đã đặt cọc',
      isApplicationAllowed: false,
    })
    expect(getAvailabilityBadge(property('rented'))).toMatchObject({
      label: 'Đang cho thuê',
      isApplicationAllowed: false,
    })
    expect(getAvailabilityBadge(property('available'))).toMatchObject({
      label: 'Đang trống',
      isApplicationAllowed: true,
    })
  })
})
