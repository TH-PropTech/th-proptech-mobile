import { apiClient } from '@/shared/api/api-client'

export interface NotificationItem {
  _id: string
  title: string
  body: string
  type: string
  isRead: boolean
  data?: Record<string, unknown>
  createdAt: string
}

export interface NotificationList {
  items: NotificationItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface NotificationQuery {
  page?: number
  limit?: number
}

export type PushPlatform = 'ios' | 'android'

export function fetchNotifications(
  query: NotificationQuery = {}
): Promise<NotificationList> {
  const params = new URLSearchParams()
  if (query.page !== undefined) params.set('page', String(query.page))
  if (query.limit !== undefined) params.set('limit', String(query.limit))
  const search = params.toString()
  return apiClient.get<NotificationList>(
    search ? `/notifications?${search}` : '/notifications'
  )
}

export async function fetchUnreadCount(): Promise<number> {
  const { count } = await apiClient.get<{ count: number }>(
    '/notifications/unread-count'
  )
  return count
}

export function markNotificationRead(id: string): Promise<NotificationItem> {
  return apiClient.patch<NotificationItem>(
    `/notifications/${encodeURIComponent(id)}/read`,
    {}
  )
}

export function markAllNotificationsRead(): Promise<{ success: boolean }> {
  return apiClient.patch<{ success: boolean }>('/notifications/read-all', {})
}

export function registerPushToken(
  token: string,
  platform: PushPlatform
): Promise<{ success: boolean }> {
  return apiClient.post<{ success: boolean }>('/notifications/push-tokens', {
    token,
    platform,
  })
}

/** Token Expo có dấu `[ ]` nên phải mã hóa trước khi đưa vào đường dẫn. */
export function unregisterPushToken(
  token: string
): Promise<{ success: boolean }> {
  return apiClient.delete<{ success: boolean }>(
    `/notifications/push-tokens/${encodeURIComponent(token)}`
  )
}
