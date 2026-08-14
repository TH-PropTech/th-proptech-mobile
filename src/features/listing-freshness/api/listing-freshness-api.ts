import { apiClient } from '@/shared/api/api-client'

export interface MobileListingFreshness {
  apartmentId: string
  status: 'fresh' | 'needs_confirmation' | 'stale'
  daysSinceUpdate: number
  needsConfirmation: boolean
  lastUpdatedAt: string
}

export async function getListingFreshnessMobile(
  apartmentId: string
): Promise<MobileListingFreshness> {
  return apiClient.get<MobileListingFreshness>(
    `/listing-freshness/${apartmentId}`
  )
}
