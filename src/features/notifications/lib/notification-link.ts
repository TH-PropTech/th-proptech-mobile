import type { NotificationItem } from '../api/notifications-api'

/** Đường dẫn hợp đồng của thông báo; không có `contractId` hợp lệ thì không điều hướng. */
export function getNotificationContractHref(
  item: Pick<NotificationItem, 'data'>
): string | null {
  const contractId = item.data?.contractId
  if (typeof contractId !== 'string' || contractId.trim() === '') return null
  return `/contracts/${encodeURIComponent(contractId.trim())}`
}
