import { ApiClientError, apiClient } from '@/shared/api/api-client'
export interface MobileNearbyFacility {
  type: string
  name: string
  distanceMeters: number
}
export interface MobileAreaProfile {
  _id: string
  district: string
  overview: string
  facilities: MobileNearbyFacility[]
  source: string
  disclaimer: string
  lastSurveyedAt: string
}
export async function getAreaProfileForApartmentMobile(
  apartmentId: string
): Promise<MobileAreaProfile | null> {
  try {
    return await apiClient.get<MobileAreaProfile>(
      `/area-profiles/apartment/${apartmentId}`
    )
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null
    throw error
  }
}
