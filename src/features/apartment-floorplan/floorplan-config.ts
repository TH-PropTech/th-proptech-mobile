import type { PropertyDetail } from '@/domain/types'
import {
  normalizeFloorplanDesigns,
  type FloorplanDesign,
} from './floorplan-design'

export type MobileFurnishingLevel = 'bare' | 'partial' | 'full'

export interface MobileFloorplanConfig {
  version: 1
  apartmentId: string
  bedrooms: number
  bathrooms: number
  areaM2: number
  furnishing: MobileFurnishingLevel
  /** Thiết kế đang bật của căn hộ; rỗng = viewer tự chọn phong cách mặc định. */
  designs?: FloorplanDesign[]
  designId?: string | null
}

const MAX_BEDROOMS = 8
const MAX_BATHROOMS = 8
const MAX_AREA_M2 = 1_000

function isBoundedNumber(value: unknown, maximum: number): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= maximum
  )
}

function isFurnishing(value: unknown): value is MobileFurnishingLevel {
  return value === 'bare' || value === 'partial' || value === 'full'
}

export function normalizeMobileFloorplanConfig(
  input: unknown
): MobileFloorplanConfig | null {
  if (!input || typeof input !== 'object') return null
  const candidate = input as Partial<MobileFloorplanConfig>
  if (
    typeof candidate.apartmentId !== 'string' ||
    !candidate.apartmentId.trim()
  )
    return null
  if (!isBoundedNumber(candidate.bedrooms, MAX_BEDROOMS)) return null
  if (!isBoundedNumber(candidate.bathrooms, MAX_BATHROOMS)) return null
  if (!isBoundedNumber(candidate.areaM2, MAX_AREA_M2) || candidate.areaM2 <= 0)
    return null
  if (!isFurnishing(candidate.furnishing)) return null
  return {
    version: 1,
    apartmentId: candidate.apartmentId.trim(),
    bedrooms: Math.floor(candidate.bedrooms),
    bathrooms: Math.floor(candidate.bathrooms),
    areaM2: candidate.areaM2,
    furnishing: candidate.furnishing,
    designs: normalizeFloorplanDesigns(candidate.designs),
    designId:
      typeof candidate.designId === 'string' && candidate.designId
        ? candidate.designId
        : null,
  }
}

function mapFurniture(label: string): MobileFurnishingLevel {
  const normalized = label.trim().toLocaleLowerCase('vi-VN')
  if (normalized.includes('không')) return 'bare'
  if (normalized.includes('đầy') || normalized.includes('cao cấp'))
    return 'full'
  return 'partial'
}

export function toMobileFloorplanConfig(
  property: Pick<
    PropertyDetail,
    'id' | 'bedrooms' | 'bathrooms' | 'area' | 'furniture'
  >,
  designs: FloorplanDesign[] = []
): MobileFloorplanConfig | null {
  return normalizeMobileFloorplanConfig({
    apartmentId: property.id,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    areaM2: property.area,
    furnishing: mapFurniture(property.furniture),
    designs,
  })
}
