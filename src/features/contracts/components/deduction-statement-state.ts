import type {
  DeductionLineInput,
  DepositStatement,
  RefundInput,
  UtilitySuggestion,
  UtilitySuggestionNote,
} from '../api/move-out-api'

export const DEDUCTION_MAX_LINES = 50
export const DEDUCTION_MAX_PHOTOS = 5
export const DEDUCTION_REASON_MAX = 500
export const REFUND_NOTE_MAX = 500
export const REFUND_REF_MAX = 100

/** Dòng đang soạn: số tiền giữ dạng chuỗi để ô nhập sửa được từng ký tự. */
export interface DeductionLineDraft {
  reason: string
  amount: string
  evidenceUrls: string[]
  source?: 'meter-suggestion' | 'overstay-rent-suggestion'
}

export const SUGGESTION_LABELS: Record<
  NonNullable<DeductionLineDraft['source']>,
  string
> = {
  'meter-suggestion': 'Gợi ý từ chỉ số công tơ',
  'overstay-rent-suggestion': 'Gợi ý tiền thuê thời gian chậm trả nhà',
}

export const UTILITY_SUGGESTION_NOTES: Record<UtilitySuggestionNote, string> = {
  NO_RATES:
    'Hợp đồng không ghi đơn giá điện, nước nên chưa gợi ý được. Bạn có thể tự thêm khoản và đính ảnh công tơ.',
  NO_MOVE_IN_READINGS:
    'Biên bản nhận nhà không có chỉ số điện, nước nên chưa gợi ý được khoản điện nước.',
  ELECTRICITY_READING_REGRESSION:
    'Chỉ số điện lúc trả nhà nhỏ hơn lúc nhận nhà, nên chưa gợi ý khoản điện.',
  WATER_READING_REGRESSION:
    'Chỉ số nước lúc trả nhà nhỏ hơn lúc nhận nhà, nên chưa gợi ý khoản nước.',
  NO_SERVICE_MONTHS:
    'Nhập số tháng phí dịch vụ chưa thu nếu muốn gợi ý khoản dịch vụ.',
}

export function toDrafts(lines: DeductionLineInput[]): DeductionLineDraft[] {
  return lines.map(line => ({
    reason: line.reason,
    amount: String(line.amount),
    evidenceUrls: line.evidenceUrls ?? [],
    ...(line.source && line.source !== 'manual' ? { source: line.source } : {}),
  }))
}

export function toInputs(drafts: DeductionLineDraft[]): DeductionLineInput[] {
  return drafts.map(line => ({
    reason: line.reason.trim(),
    amount: Number(line.amount),
    ...(line.evidenceUrls.length > 0
      ? { evidenceUrls: line.evidenceUrls }
      : {}),
    ...(line.source ? { source: line.source } : {}),
  }))
}

export function deductionTotal(drafts: DeductionLineDraft[]): number {
  return drafts.reduce((sum, line) => sum + (Number(line.amount) || 0), 0)
}

export type DeductionProblem = 'exceeds-deposit' | 'incomplete-line' | null

/** Mỗi dòng cần lý do và số tiền nguyên từ 1 đồng; tổng không vượt tiền cọc. */
export function deductionProblem(
  drafts: DeductionLineDraft[],
  depositAmount: number
): DeductionProblem {
  const incomplete = drafts.some(
    line => !line.reason.trim() || !(Number(line.amount) >= 1)
  )
  if (incomplete) return 'incomplete-line'
  if (deductionTotal(drafts) > depositAmount) return 'exceeds-deposit'
  return null
}

/** Gợi ý mới thay gợi ý cũ; khoản chủ nhà tự nhập được giữ nguyên. */
export function applySuggestion(
  drafts: DeductionLineDraft[],
  suggestion: UtilitySuggestion
): DeductionLineDraft[] {
  return [
    ...drafts.filter(line => !line.source),
    ...suggestion.lines.map(line => ({
      reason: line.reason,
      amount: String(line.amount),
      evidenceUrls: line.evidenceUrls,
      source: line.source,
    })),
  ]
}

/** Số tháng phí dịch vụ chưa thu: số nguyên từ 0 đến 60. */
export function parseUnpaidMonths(raw: string): number {
  const value = Math.floor(Number(raw) || 0)
  return Math.min(60, Math.max(0, value))
}

const REFUNDABLE_STATUSES: ReadonlySet<DepositStatement['status']> = new Set([
  'accepted',
  'disputed',
  'refund-recorded',
])

const sum = (values: number[]): number =>
  values.reduce((total, value) => total + value, 0)

/** Số cọc chủ nhà phải hoàn: cọc trừ các dòng khách chưa phản đối. */
export function refundPayable(statement: DepositStatement): number {
  const deducted = sum(
    statement.lines
      .filter(line => line.tenantResponse?.decision !== 'reject')
      .map(line => line.amount)
  )
  return Math.max(0, statement.depositAmount - deducted)
}

/** Số cọc còn phải hoàn sau các lần đã ghi. */
export function refundRemaining(statement: DepositStatement): number {
  const refunded = sum(statement.refunds.map(refund => refund.amount))
  return Math.max(0, refundPayable(statement) - refunded)
}

/** Chủ nhà ghi hoàn cọc khi bảng đã được chấp nhận (hoặc đang tranh chấp) và còn tiền phải hoàn. */
export function canRecordRefund(statement: DepositStatement): boolean {
  return (
    REFUNDABLE_STATUSES.has(statement.status) && refundRemaining(statement) > 0
  )
}

/** `yyyy-mm-dd` (giờ địa phương) của một ngày; dùng làm giá trị mặc định "ngày hoàn". */
export function toDateText(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * Đổi `yyyy-mm-dd` thành thời điểm ISO (12:00 ngày đó); `null` khi không phải ngày thật
 * hoặc là ngày sau hôm nay. Chọn hôm nay trước 12:00 thì lấy thời điểm hiện tại.
 */
export function parseRefundDate(text: string, now: Date): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim())
  if (!match) return null
  const [year, month, day] = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  ]
  const date = new Date(year, month - 1, day, 12)
  const real =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  if (!real) return null
  if (date.getTime() <= now.getTime()) return date.toISOString()
  return toDateText(date) === toDateText(now) ? now.toISOString() : null
}

export interface RefundDraft {
  amount: string
  transactionRef: string
  paidAt: string
  note: string
}

export type RefundProblem =
  | 'invalid-amount'
  | 'exceeds-remaining'
  | 'missing-ref'
  | 'invalid-date'
  | null

export function refundProblem(
  draft: RefundDraft,
  remaining: number,
  now: Date
): RefundProblem {
  const amount = Number(draft.amount)
  if (!Number.isInteger(amount) || amount < 1) return 'invalid-amount'
  if (amount > remaining) return 'exceeds-remaining'
  if (!draft.transactionRef.trim()) return 'missing-ref'
  if (!parseRefundDate(draft.paidAt, now)) return 'invalid-date'
  return null
}

export function toRefundInput(draft: RefundDraft, now: Date): RefundInput {
  const note = draft.note.trim()
  return {
    amount: Number(draft.amount),
    transactionRef: draft.transactionRef.trim(),
    paidAt: parseRefundDate(draft.paidAt, now) ?? now.toISOString(),
    ...(note ? { note } : {}),
  }
}

/** Nhãn cho khoản khấu trừ mà khách thuê chưa có phản hồi riêng. */
export function getLineNoResponseText(statement: {
  status: string
  acceptedReason?: string | null
  dispute?: unknown
}): string {
  if (statement.status === 'awaiting-tenant') return 'Khách thuê chưa phản hồi.'
  if (statement.acceptedReason === 'tenant-no-response')
    return 'Khách thuê không phản hồi nên được xem là đã đồng ý.'
  if (statement.dispute)
    return 'Khách thuê không phản hồi riêng khoản này; tranh chấp nêu ở bên dưới.'
  return 'Khách thuê không phản hồi riêng khoản này.'
}
