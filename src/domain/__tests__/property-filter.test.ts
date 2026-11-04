import { describe, expect, it } from 'vitest'
import { filterProperties } from '../property-filter'
import type { PropertySummary } from '../types'

const properties: PropertySummary[] = [
  {
    id: 'p-1',
    title: 'Căn hộ ven sông',
    projectName: 'Central Park',
    location: 'Bình Thạnh, TP.HCM',
    city: 'TP.HCM',
    priceMonthly: 18,
    area: 75,
    bedrooms: 2,
    bathrooms: 2,
    status: 'available',
    verified: true,
    image: 'image-1',
    amenities: ['pool', 'gym'],
  },
  {
    id: 'p-2',
    title: 'Studio gần Metro',
    projectName: 'Masteri Thảo Điền',
    location: 'Thảo Điền, TP.HCM',
    city: 'TP.HCM',
    priceMonthly: 12,
    area: 48,
    bedrooms: 1,
    bathrooms: 1,
    status: 'pending',
    verified: true,
    image: 'image-2',
    amenities: ['gym'],
  },
]

describe('filterProperties', () => {
  it('matches Vietnamese text without case sensitivity', () => {
    const result = filterProperties(properties, { query: 'metro' })

    expect(result.map(property => property.id)).toEqual(['p-2'])
  })

  it('combines price, bedrooms, and availability filters', () => {
    const result = filterProperties(properties, {
      maxPrice: 20,
      bedrooms: 2,
      onlyAvailable: true,
    })

    expect(result.map(property => property.id)).toEqual(['p-1'])
  })

  it('leaves out an approved listing that someone already holds or rents', () => {
    const base = properties[0] as PropertySummary
    const list: PropertySummary[] = [
      { ...base, id: 'free', rentalAvailabilityStatus: 'available' },
      { ...base, id: 'held', rentalAvailabilityStatus: 'reserved' },
      { ...base, id: 'deposit', rentalAvailabilityStatus: 'deposit-paid' },
      { ...base, id: 'rented', rentalAvailabilityStatus: 'rented' },
      { ...base, id: 'unknown' },
    ]

    const result = filterProperties(list, { onlyAvailable: true })

    expect(result.map(property => property.id)).toEqual(['free', 'unknown'])
  })
})
