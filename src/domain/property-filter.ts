import type { PropertyFilters, PropertySummary } from './types'

export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLocaleLowerCase('vi')
    .trim()
}

export function getCityCode(city?: string): string {
  if (!city) return ''
  const norm = normalize(city)
  if (
    norm.includes('ho chi minh') ||
    norm.includes('hcm') ||
    norm.includes('sai gon')
  ) {
    return 'hcm'
  }
  if (norm.includes('ha noi') || norm.includes('hn')) {
    return 'hn'
  }
  return norm
}

export function amenityMatchesKey(dbAmenity: string, key: string): boolean {
  const normAmenity = normalize(dbAmenity)
  switch (key) {
    case 'pool':
      return normAmenity.includes('be boi') || normAmenity.includes('ho boi')
    case 'gym':
      return normAmenity.includes('gym')
    case 'parking':
      return normAmenity.includes('do xe') || normAmenity.includes('parking')
    case 'elevator':
      return (
        normAmenity.includes('thang may') || normAmenity.includes('elevator')
      )
    case 'security':
      return normAmenity.includes('bao ve') || normAmenity.includes('security')
    case 'pets':
      return normAmenity.includes('thu cung') || normAmenity.includes('pet')
    case 'park':
      return normAmenity.includes('cong vien') || normAmenity.includes('park')
    default:
      return normAmenity.includes(normalize(key))
  }
}

export function filterProperties(
  properties: PropertySummary[],
  filters: PropertyFilters
): PropertySummary[] {
  const query = normalize(filters.query ?? '')

  return properties.filter(property => {
    const searchable = normalize(
      [
        property.title,
        property.projectName,
        property.location,
        property.city,
      ].join(' ')
    )

    if (query && !searchable.includes(query)) return false
    if (
      filters.city &&
      getCityCode(property.city) !== getCityCode(filters.city)
    )
      return false
    if (
      filters.maxPrice !== undefined &&
      property.priceMonthly > filters.maxPrice
    ) {
      return false
    }
    if (
      filters.bedrooms !== undefined &&
      property.bedrooms !== filters.bedrooms
    ) {
      return false
    }
    if (filters.onlyAvailable) {
      if (property.status !== 'available') return false
      // Someone holding or renting the apartment is not free, even though the listing is approved.
      if (
        property.rentalAvailabilityStatus !== undefined &&
        property.rentalAvailabilityStatus !== 'available'
      ) {
        return false
      }
    }

    if (filters.amenities && filters.amenities.length > 0) {
      const hasAll = filters.amenities.every(
        amenity =>
          (property.amenities as string[]).includes(amenity) ||
          property.amenities.some(a => amenityMatchesKey(a, amenity))
      )
      if (!hasAll) return false
    }

    return true
  })
}
