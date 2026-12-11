// Từ điển nhãn tiếng Việt cho mã trạng thái backend.
// PHẢI giữ đồng bộ tay với frontend/src/features/contracts/lib/contract-labels.ts.
export const NOT_UPDATED_LABEL = 'Chưa cập nhật'

const CONTRACT_STATUS_LABELS: Record<string, string> = {
  draft: 'Bản nháp',
  'deposit-pending': 'Chờ đặt cọc',
  'deposit-paid': 'Đã đặt cọc',
  'awaiting-signature': 'Chờ ký',
  'fully-signed-pending-deposit': 'Đã ký, chờ đặt cọc',
  active: 'Đang hiệu lực',
  terminated: 'Đã chấm dứt',
  cancelled: 'Đã hủy',
  completed: 'Hoàn tất',
}

const RENTAL_APPLICATION_STATUS_LABELS: Record<string, string> = {
  pending: 'Chờ chủ nhà phản hồi',
  accepted: 'Đã chấp nhận',
  rejected: 'Đã từ chối',
}

/** Mã nội bộ lạ: bỏ `_`/`-`, chữ thường, viết hoa chữ đầu; không bao giờ hiện mã thô. */
export function humanizeCode(code: string): string {
  const text = code.replace(/[_-]+/g, ' ').trim().toLowerCase()
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : NOT_UPDATED_LABEL
}

export function getContractStatusLabel(status: string): string {
  return CONTRACT_STATUS_LABELS[status] ?? humanizeCode(status)
}

export type ContractStatusTone = 'success' | 'warning' | 'danger' | 'muted'

const CONTRACT_STATUS_TONES: Record<string, ContractStatusTone> = {
  active: 'success',
  'deposit-pending': 'warning',
  'deposit-paid': 'warning',
  'awaiting-signature': 'warning',
  'fully-signed-pending-deposit': 'warning',
  cancelled: 'danger',
  completed: 'muted',
  terminated: 'muted',
  draft: 'muted',
}

/** Màu huy hiệu theo ngữ nghĩa trạng thái hợp đồng; mã lạ dùng màu trung tính. */
export function getContractStatusTone(status: string): ContractStatusTone {
  return CONTRACT_STATUS_TONES[status] ?? 'muted'
}

const FINISHED_CONTRACT_STATUSES = new Set([
  'completed',
  'terminated',
  'cancelled',
])

/** Gom hợp đồng thành hai nhóm "Đang xử lý" và "Đã kết thúc", giữ nguyên thứ tự API. */
export function groupContracts<T extends { status: string }>(
  items: readonly T[]
): { active: T[]; finished: T[] } {
  const active: T[] = []
  const finished: T[] = []
  for (const item of items) {
    if (FINISHED_CONTRACT_STATUSES.has(item.status)) {
      finished.push(item)
    } else {
      active.push(item)
    }
  }
  return { active, finished }
}

export function getRentalApplicationStatusLabel(status: string): string {
  return RENTAL_APPLICATION_STATUS_LABELS[status] ?? humanizeCode(status)
}

/** Tên hiển thị: thiếu hoặc rỗng thì "Chưa cập nhật". */
export function displayOrNotUpdated(value: string | null | undefined): string {
  const text = value?.trim()
  return text ? text : NOT_UPDATED_LABEL
}
