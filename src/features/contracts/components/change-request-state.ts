import type {
  ChangeRequestStatus,
  ContractChangeRequest,
} from '../api/change-requests-api'

const STATUS_LABELS: Record<ChangeRequestStatus, string> = {
  'pending-counterparty': 'Chờ phản hồi',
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

export const isMoneyField = (field: string): boolean => MONEY_FIELDS.has(field)

/** Chỉ giữ chữ số: giá trị tiền được lưu dạng chuỗi số, hiển thị thì ngăn cách hàng nghìn. */
export const toMoneyDigits = (raw: string): string => raw.replace(/\D/g, '')

/** `5000000` -> `5.000.000`; chuỗi rỗng giữ rỗng để ô nhập xóa được hết. */
export function formatMoneyDigits(raw: string): string {
  const digits = toMoneyDigits(raw)
  return digits === ''
    ? ''
    : new Intl.NumberFormat('vi-VN').format(Number(digits))
}

export const CHANGE_REQUEST_CUSTOM_CLAUSES_MAX = 2000
export const CHANGE_REQUEST_REASON_MAX = 500

export type ChangeRequestFieldKind = 'number' | 'text'

export interface ChangeRequestDraft {
  changes: { field: string; after: number | string }[]
  reason: string
}

/** Trường cho phép đề nghị đổi trước khi khóa hợp đồng; cùng danh sách với web. */
export const CHANGE_REQUEST_FIELD_OPTIONS: readonly {
  field: string
  kind: ChangeRequestFieldKind
  needsConsent: boolean
}[] = [
  { field: 'monthlyRent', kind: 'number', needsConsent: true },
  { field: 'deposit', kind: 'number', needsConsent: true },
  { field: 'durationMonths', kind: 'number', needsConsent: true },
  { field: 'paymentDay', kind: 'number', needsConsent: false },
  { field: 'latePenaltyRate', kind: 'number', needsConsent: false },
  { field: 'terminationNoticeDays', kind: 'number', needsConsent: false },
  { field: 'customClauses', kind: 'text', needsConsent: true },
]

/** Đổi chuỗi nhập thành giá trị gửi lên; `undefined` khi không hợp lệ. */
export function parseChangeInput(
  kind: ChangeRequestFieldKind,
  raw: string
): number | string | undefined {
  if (kind === 'text') return raw.trim().length > 0 ? raw.trim() : undefined
  if (raw.trim() === '') return undefined
  const value = Number(raw)
  return Number.isFinite(value) ? value : undefined
}

const ERROR_MESSAGES: readonly (readonly [string, string])[] = [
  [
    'CONTRACT_CONTENT_LOCKED',
    'Hợp đồng đã khóa nội dung. Muốn thay đổi, hãy hủy hợp đồng và tạo lại.',
  ],
  [
    'CONTRACT_CHANGE_REQUEST_IN_PROGRESS',
    'Đang có một yêu cầu chờ phản hồi, chưa gửi thêm được.',
  ],
  [
    'CONTRACT_REVISION_STALE',
    'Hợp đồng vừa được cập nhật. Vui lòng mở lại và gửi lại yêu cầu.',
  ],
  [
    'CONTRACT_CHANGE_REQUEST_NO_CHANGE',
    'Giá trị mới giống giá trị hiện tại, không có gì để đổi.',
  ],
  [
    'CONTRACT_CHANGE_REQUEST_VIOLATES_LAW',
    'Giá trị mới vi phạm quy định pháp luật về thuê nhà.',
  ],
  [
    'CONTRACT_CHANGE_CLAUSES_INVALID',
    'Điều khoản riêng không hợp lệ hoặc quá dài.',
  ],
  [
    'CONTRACT_CHANGE_FIELD_NOT_ALLOWED',
    'Nội dung này không được phép đề nghị chỉnh sửa.',
  ],
]

/** Câu tiếng Việt cho lỗi backend khi tạo yêu cầu; mã lạ thì dùng câu chung. */
export function describeChangeRequestError(cause: unknown): string {
  const text = cause instanceof Error ? cause.message : ''
  const match = ERROR_MESSAGES.find(([code]) => text.includes(code))
  return match
    ? match[1]
    : 'Không gửi được yêu cầu chỉnh sửa. Vui lòng thử lại.'
}

/** Khóa chống gửi trùng khi bấm hai lần hoặc mạng chập chờn. */
export function newChangeRequestKey(): string {
  return `cr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function getChangeRequestStatusLabel(
  status: ChangeRequestStatus,
  requestedRole?: 'tenant' | 'landlord'
): string {
  if (status === 'pending-counterparty' && requestedRole) {
    return requestedRole === 'tenant'
      ? 'Chờ chủ nhà phản hồi'
      : 'Chờ khách thuê phản hồi'
  }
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

/** Người đề nghị chỉ rút được; phía được đề nghị đồng ý hoặc từ chối. */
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
