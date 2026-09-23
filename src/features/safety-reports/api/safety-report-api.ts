import { apiClient } from '@/shared/api/api-client'

export type SafetyReportCategory =
  | 'fake_listing'
  | 'external_payment'
  | 'wrong_info'
  | 'harassment'
  | 'spam'
  | 'danger'

export interface CreateReportPayload {
  targetType: 'listing' | 'user' | 'message'
  targetId: string
  targetTitle?: string
  category: SafetyReportCategory
  description: string
  evidenceUrls?: string[]
}

export interface MobileSafetyReport extends CreateReportPayload {
  _id: string
  status: 'pending' | 'investigating' | 'resolved' | 'dismissed' | 'appealed'
  createdAt: string
}

export async function createSafetyReportMobile(
  payload: CreateReportPayload
): Promise<MobileSafetyReport> {
  return apiClient.post<MobileSafetyReport>('/safety-reports', payload)
}

export async function getMySafetyReportsMobile(): Promise<{
  items: MobileSafetyReport[]
  total: number
}> {
  return apiClient.get<{ items: MobileSafetyReport[]; total: number }>(
    '/safety-reports/my'
  )
}
