import { apiClient } from '@/shared/api/api-client'

export interface MobilePriceBenchmarkCriteria {
  district: string
  bedrooms: number
  priceMonthly: number
  area?: number
  furniture?: string
}

export interface MobilePriceBenchmark {
  median: number | null
  p25: number | null
  p75: number | null
  sampleCount: number
  confidence: 'low' | 'medium' | 'high' | 'insufficient'
  classification:
    | 'below_market'
    | 'fair_range'
    | 'above_market'
    | 'not_enough_data'
  calculatedAt: string
}

export async function getPriceBenchmarkMobile(
  criteria: MobilePriceBenchmarkCriteria
): Promise<MobilePriceBenchmark> {
  const query = new URLSearchParams({
    district: criteria.district,
    bedrooms: String(criteria.bedrooms),
    priceMonthly: String(criteria.priceMonthly),
  })
  if (criteria.area !== undefined) query.set('area', String(criteria.area))
  if (criteria.furniture) query.set('furniture', criteria.furniture)
  return apiClient.get<MobilePriceBenchmark>(
    `/price-benchmark?${query.toString()}`
  )
}
