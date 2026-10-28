import { useCallback, useEffect, useRef, useState } from 'react'
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem,
} from '../api/notifications-api'

const PAGE_SIZE = 20

export type NotificationListStatus = 'loading' | 'ready' | 'error'

interface UseNotificationListOptions {
  /** Gọi sau khi đọc thông báo thành công, để làm mới số chưa đọc ở header. */
  onChanged: () => void
}

export interface UseNotificationListResult {
  items: NotificationItem[]
  status: NotificationListStatus
  refreshing: boolean
  hasMore: boolean
  refresh: () => Promise<void>
  loadMore: () => Promise<void>
  /** Các thao tác trả `true` khi thành công, `false` khi lỗi (đã ghi log). */
  markRead: (id: string) => Promise<boolean>
  markAllRead: () => Promise<boolean>
}

function appendUnique(
  current: NotificationItem[],
  incoming: NotificationItem[]
): NotificationItem[] {
  const seen = new Set(current.map(item => item._id))
  return [...current, ...incoming.filter(item => !seen.has(item._id))]
}

export function useNotificationList({
  onChanged,
}: UseNotificationListOptions): UseNotificationListResult {
  const [items, setItems] = useState<NotificationItem[]>([])
  const [status, setStatus] = useState<NotificationListStatus>('loading')
  const [refreshing, setRefreshing] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const loadingMore = useRef(false)
  const onChangedRef = useRef(onChanged)

  useEffect(() => {
    onChangedRef.current = onChanged
  }, [onChanged])

  const loadFirstPage = useCallback(async (): Promise<void> => {
    try {
      const result = await fetchNotifications({ page: 1, limit: PAGE_SIZE })
      setItems(result.items)
      setPage(1)
      setTotalPages(result.totalPages)
      setStatus('ready')
    } catch (error) {
      console.warn('Failed to load notifications:', error)
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    void loadFirstPage()
  }, [loadFirstPage])

  const refresh = useCallback(async (): Promise<void> => {
    setRefreshing(true)
    try {
      await loadFirstPage()
    } finally {
      setRefreshing(false)
    }
  }, [loadFirstPage])

  const loadMore = useCallback(async (): Promise<void> => {
    if (loadingMore.current || page >= totalPages) return
    loadingMore.current = true
    try {
      const result = await fetchNotifications({
        page: page + 1,
        limit: PAGE_SIZE,
      })
      setItems(current => appendUnique(current, result.items))
      setPage(result.page)
      setTotalPages(result.totalPages)
    } catch (error) {
      console.warn('Failed to load more notifications:', error)
    } finally {
      loadingMore.current = false
    }
  }, [page, totalPages])

  const markRead = useCallback(
    async (id: string): Promise<boolean> => {
      if (items.find(item => item._id === id)?.isRead) return true
      try {
        await markNotificationRead(id)
      } catch (error) {
        console.warn('Failed to mark notification as read:', error)
        return false
      }
      setItems(current =>
        current.map(item =>
          item._id === id ? { ...item, isRead: true } : item
        )
      )
      onChangedRef.current()
      return true
    },
    [items]
  )

  const markAllRead = useCallback(async (): Promise<boolean> => {
    try {
      await markAllNotificationsRead()
    } catch (error) {
      console.warn('Failed to mark all notifications as read:', error)
      return false
    }
    setItems(current => current.map(item => ({ ...item, isRead: true })))
    onChangedRef.current()
    return true
  }, [])

  return {
    items,
    status,
    refreshing,
    hasMore: page < totalPages,
    refresh,
    loadMore,
    markRead,
    markAllRead,
  }
}
