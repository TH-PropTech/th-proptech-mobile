import { apiClient } from '@/shared/api/api-client'

export interface MobileLivingCostResult {
  totalEstimate: { low: number; mid: number; high: number }
  electricityEstimate: { low: number; mid: number; high: number }
  waterEstimate: { low: number; mid: number; high: number }
  affordabilityStatus: 'affordable' | 'tight' | 'over_budget' | 'unknown'
  confidenceLabel: 'high' | 'medium' | 'low'
}

export interface MobileLivingCostProfile extends MobileLivingCostResult {
  _id: string
  name: string
  createdAt: string
  updatedAt: string
}

export async function calculateLivingCostMobile(payload: {
  monthlyRent: number
  occupants?: number
  serviceFee?: number
  parkingFee?: number
  internetFee?: number
}): Promise<MobileLivingCostResult> {
  return apiClient.post<MobileLivingCostResult>(
    '/living-cost/calculate',
    payload
  )
}

export async function saveLivingCostProfileMobile(payload: {
  name: string
  monthlyRent: number
  occupants?: number
  serviceFee?: number
  parkingFee?: number
  internetFee?: number
}): Promise<MobileLivingCostProfile> {
  return apiClient.post<MobileLivingCostProfile>(
    '/living-cost/profiles',
    payload
  )
}

export async function getLivingCostProfilesMobile(): Promise<{
  items: MobileLivingCostProfile[]
  total: number
}> {
  return apiClient.get<{
    items: MobileLivingCostProfile[]
    total: number
  }>('/living-cost/profiles')
}

export async function deleteLivingCostProfileMobile(
  profileId: string
): Promise<void> {
  await apiClient.delete(`/living-cost/profiles/${profileId}`)
}
