import { apiClient } from '@/shared/api/api-client'

export interface MobileRiskLayer {
  _id: string
  district: string
  layerType: string
  severity: number
  source: string
  timestamp: string
  confidence: number
  geoJson: Record<string, unknown> | null
}

export interface MobileRiskScore {
  status: 'available' | 'insufficient_data'
  score: number | null
  district: string
  layers: MobileRiskLayer[]
}

export async function getLocationRiskMobile(
  apartmentId: string,
  weights?: Record<string, number>
): Promise<MobileRiskScore> {
  return apiClient.post<MobileRiskScore>('/location-risk/score', {
    apartmentId,
    ...(weights ? { weights } : {}),
  })
}
