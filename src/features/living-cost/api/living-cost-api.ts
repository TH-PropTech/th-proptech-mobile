import { apiClient } from '../../../shared/api/api-client'

export interface MobileLivingCostResult {
  totalEstimate: { low: number; mid: number; high: number }
  electricityEstimate: { low: number; mid: number; high: number }
  waterEstimate: { low: number; mid: number; high: number }
  affordabilityStatus: 'affordable' | 'tight' | 'over_budget' | 'unknown'
  confidenceLabel: 'high' | 'medium' | 'low'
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
