import type { NotificationItem } from '../api/notifications-api'

/** Đường dẫn hợp đồng của thông báo; không có `contractId` hợp lệ thì không điều hướng. */
export function getNotificationContractHref(
  item: Pick<NotificationItem, 'data'>
): string | null {
  const contractId = item.data?.contractId
  if (typeof contractId !== 'string' || contractId.trim() === '') return null
  return `/contracts/${encodeURIComponent(contractId.trim())}`
}

/** Chạm vào push: tin nhắn mới mở thẳng hội thoại, loại khác mở trang thông báo. */
export function getPushHref(
  data: Record<string, unknown> | null | undefined,
  fallback: string
): string {
  const conversationId = data?.conversationId
  if (
    data?.type === 'chat' &&
    typeof conversationId === 'string' &&
    conversationId
  ) {
    return `/messages/${encodeURIComponent(conversationId)}`
  }
  return fallback
}
