import { apiClient } from '@/shared/api/api-client'
export interface MobileScoreBreakdown {
  category: string
  label: string
  score: number
  maxScore: number
}
export interface MobileChecklistItem {
  id: string
  label: string
  priority: 'high' | 'medium' | 'low'
  completed: boolean
  category: string
}
export interface MobileQualityScore {
  score: number
  maxScore: 100
  grade: 'excellent' | 'good' | 'fair' | 'poor'
  breakdown: MobileScoreBreakdown[]
  checklist: MobileChecklistItem[]
}
export async function getListingQualityScoreMobile(
  apartmentId: string
): Promise<MobileQualityScore> {
  return apiClient.get<MobileQualityScore>(`/apartments/${apartmentId}/quality`)
}
