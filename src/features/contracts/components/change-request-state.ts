import type {
  ChangeRequestStatus,
  ContractChangeRequest,
} from '../api/change-requests-api'

const STATUS_LABELS: Record<ChangeRequestStatus, string> = {
  'pending-counterparty': 'Chờ bên còn lại phản hồi',
  applied: 'Đã đồng ý và cập nhật hợp đồng',
  rejected: 'Bị từ chối',
  cancelled: 'Đã hủy',
  expired: 'Đã hết hạn',
}

const FIELD_LABELS: Record<string, string> = {
  monthlyRent: 'Giá thuê hàng tháng',
  deposit: 'Tiền cọc',
  durationMonths: 'Thời hạn thuê (tháng)',
  paymentDay: 'Ngày thanh toán hằng tháng',
  latePenaltyRate: 'Lãi phạt chậm đóng (%/năm)',
  terminationNoticeDays: 'Số ngày báo trước khi chấm dứt',
  utilities: 'Bên chịu tiện ích',
  handoverNotes: 'Ghi chú bàn giao',
  inventoryReference: 'Mã danh mục tài sản',
  customClauses: 'Điều khoản riêng của chủ nhà',
}

const MONEY_FIELDS = new Set(['monthlyRent', 'deposit'])

export function getChangeRequestStatusLabel(
  status: ChangeRequestStatus
): string {
  return STATUS_LABELS[status]
}

export function getChangeFieldLabel(field: string): string {
  return FIELD_LABELS[field] ?? 'Nội dung khác'
}

export function formatChangeValue(field: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return 'Chưa có'
  if (typeof value === 'number' && MONEY_FIELDS.has(field))
    return `${new Intl.NumberFormat('vi-VN').format(value)} ₫`
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

export interface ChangeRequestActions {
  canAccept: boolean
  canReject: boolean
  canWithdraw: boolean
}

/** Người đề nghị chỉ rút được; bên còn lại đồng ý hoặc từ chối. */
export function getChangeRequestActions(
  request: Pick<ContractChangeRequest, 'status' | 'requestedBy'>,
  userId: string
): ChangeRequestActions {
  const pending = request.status === 'pending-counterparty'
  const isRequester = request.requestedBy === userId
  return {
    canAccept: pending && !isRequester,
    canReject: pending && !isRequester,
    canWithdraw: pending && isRequester,
  }
}
