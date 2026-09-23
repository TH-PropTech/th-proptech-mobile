import { apiClient } from '@/shared/api/api-client'

export interface MobileSavedSearch {
  _id: string
  name: string
  filters: Record<string, string | number | boolean | string[] | undefined>
  alertEnabled: boolean
  alertFrequency: 'instant' | 'daily' | 'weekly'
  matchCount: number
}

export interface MobileSearchAlert {
  _id: string
  apartmentId: string
  apartmentTitle: string
  matchReason: string
  isRead: boolean
  createdAt: string
}

export async function getSavedSearchesMobile(): Promise<{
  items: MobileSavedSearch[]
  total: number
}> {
  return apiClient.get<{ items: MobileSavedSearch[]; total: number }>(
    '/saved-searches'
  )
}

export async function createSavedSearchMobile(payload: {
  name: string
  filters: MobileSavedSearch['filters']
  alertEnabled?: boolean
}): Promise<MobileSavedSearch> {
  return apiClient.post<MobileSavedSearch>('/saved-searches', payload)
}

export async function toggleSavedSearchAlertMobile(
  searchId: string,
  enabled: boolean
): Promise<MobileSavedSearch> {
  return apiClient.patch<MobileSavedSearch>(
    `/saved-searches/${searchId}/toggle-alert`,
    { enabled }
  )
}

export async function deleteSavedSearchMobile(searchId: string): Promise<void> {
  await apiClient.delete(`/saved-searches/${searchId}`)
}

export async function getSearchAlertsMobile(): Promise<{
  items: MobileSearchAlert[]
  total: number
}> {
  return apiClient.get<{ items: MobileSearchAlert[]; total: number }>(
    '/saved-searches/alerts'
  )
}

export async function markSearchAlertReadMobile(
  alertId: string
): Promise<MobileSearchAlert> {
  return apiClient.patch<MobileSearchAlert>(
    `/saved-searches/alerts/${alertId}/read`,
    {}
  )
}

export async function markAllSearchAlertsReadMobile(): Promise<{
  success: boolean
}> {
  return apiClient.patch<{ success: boolean }>(
    '/saved-searches/alerts/read-all',
    {}
  )
}
