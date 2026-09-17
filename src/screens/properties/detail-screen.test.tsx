import { describe, expect, it } from 'vitest'
import type { PropertyDetail } from '@/domain/types'
import { getAvailabilityBadge } from './availability-badge'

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
    expect(getAvailabilityBadge(property('reserved')).label).toBe(
      'Có người giữ chỗ'
    )
    expect(getAvailabilityBadge(property('deposit-paid')).label).toBe(
      'Đã đặt cọc'
    )
    expect(getAvailabilityBadge(property('rented')).label).toBe('Đang cho thuê')
    expect(getAvailabilityBadge(property('available')).label).toBe('Đang trống')
  })
})
