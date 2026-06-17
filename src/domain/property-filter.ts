import type { PropertyFilters, PropertySummary } from './types'

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLocaleLowerCase('vi')
    .trim()
}

function getCityCode(city?: string): string {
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
    if (filters.onlyAvailable && property.status !== 'available') return false

    return true
  })
}
