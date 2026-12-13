import { apiClient, ApiClientError } from '@/shared/api/api-client'

export type MoveOutHandoverStatus = 'recorded' | 'completed' | 'disputed'

export interface MoveOutInventoryItem {
  name: string
  quantity: number
  conditionAtMoveIn: 'good' | 'damaged' | null
  noteAtMoveIn?: string | null
  condition: 'good' | 'damaged' | 'missing'
  note?: string | null
}

export interface MoveOutHandover {
  _id: string
  contractId: string
  revision: number
  handedBackAt: string
  meterReadings: { electricity: number; water: number }
  keyCount: number
  meterPhotos?: { electricity: string[]; water: string[] } | null
  inventoryItems: MoveOutInventoryItem[]
  notes?: string | null
  discrepancies: { revision: number; note: string; at: string }[]
  responseDueAt: string | null
  status: MoveOutHandoverStatus
  handoverHash: string
  tenantConfirmation: { at: string; hash: string } | null
  completedAt: string | null
  completionReason: 'both-confirmed' | 'tenant-no-response' | null
  dispute: { by: string; note: string; at: string } | null
}

export type DepositStatementStatus =
  | 'draft'
  | 'awaiting-tenant'
  | 'accepted'
  | 'disputed'
  | 'refund-recorded'
  | 'closed'

export interface DepositStatementLine {
  id: string
  reason: string
  amount: number
  evidenceUrls: string[]
  source?: 'manual' | 'meter-suggestion' | 'overstay-rent-suggestion'
  tenantResponse: {
    decision: 'accept' | 'reject'
    note?: string | null
    at: string
  } | null
}

export interface DepositRefund {
  id: string
  amount: number
  transactionRef: string
  paidAt: string
  note?: string | null
  recordedAt: string
  tenantAcknowledgedAt: string | null
  /** Lãi chủ nhà chậm hoàn cọc; vắng hoặc null khi hoàn đúng hạn. */
  lateInterest?: {
    ratePerYear: number
    daysLate: number
    amount: number
    legalBasis: string
  } | null
}

export interface DepositStatement {
  _id: string
  contractId: string
  status: DepositStatementStatus
  depositAmount: number
  lines: DepositStatementLine[]
  refunds: DepositRefund[]
  responseDueAt: string | null
  refundDueAt: string | null
  refundOverdueAt?: string | null
  /** Lãi chậm hoàn tạm tính đến hôm nay; chỉ để hiển thị. */
  accruedRefundInterest?: number | null
  acceptedReason:
    | 'tenant-accepted'
    | 'tenant-no-response'
    | 'no-deductions'
    | null
  closeReason:
    | 'tenant-acknowledged'
    | 'tenant-no-acknowledge'
    | 'no-refund-due'
    | null
  dispute: { by: string; note: string; at: string } | null
}

/** Một dòng chủ nhà soạn trong bảng khấu trừ cọc. */
export interface DeductionLineInput {
  reason: string
  amount: number
  evidenceUrls?: string[]
  source?: 'manual' | 'meter-suggestion' | 'overstay-rent-suggestion'
}

export type UtilitySuggestionNote =
  | 'NO_RATES'
  | 'NO_MOVE_IN_READINGS'
  | 'ELECTRICITY_READING_REGRESSION'
  | 'WATER_READING_REGRESSION'
  | 'NO_SERVICE_MONTHS'

/** Gợi ý khoản điện, nước, dịch vụ tính từ chỉ số công tơ; chỉ tính, không ghi. */
export interface UtilitySuggestion {
  lines: {
    kind: 'electricity' | 'water' | 'service' | 'overstay-rent'
    reason: string
    amount: number
    evidenceUrls: string[]
    source: 'meter-suggestion' | 'overstay-rent-suggestion'
  }[]
  notes: UtilitySuggestionNote[]
}

export interface RefundInput {
  amount: number
  transactionRef: string
  paidAt: string
  note?: string
}

export interface LineResponseInput {
  lineId: string
  decision: 'accept' | 'reject'
  note?: string
}

const enc = encodeURIComponent
const handoverPath = (id: string): string =>
  `/move-out-handovers/contract/${enc(id)}`
const statementPath = (id: string): string =>
  `/deposit-settlement-statements/contract/${enc(id)}`

/** 404 means the other side has not started yet: an empty state, not an error. */
async function getOrNull<T>(path: string): Promise<T | null> {
  try {
    return await apiClient.get<T>(path)
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null
    throw error
  }
}

export const getMoveOutHandover = (
  id: string
): Promise<MoveOutHandover | null> =>
  getOrNull<MoveOutHandover>(handoverPath(id))

export const getDepositStatement = (
  id: string
): Promise<DepositStatement | null> =>
  getOrNull<DepositStatement>(statementPath(id))

export interface RecordMoveOutInput {
  handedBackAt: string
  electricity: number
  water: number
  keyCount: number
  meterPhotos: { electricity: string[]; water: string[] }
  notes?: string
  /** Tình trạng thiết bị, nội thất khi trả; vắng thì biên bản không có danh mục. */
  inventoryItems?: {
    name: string
    quantity: number
    condition: 'good' | 'damaged' | 'missing'
    note?: string
  }[]
  acknowledgeMeterRegression?: boolean
}

/** Chủ nhà ghi biên bản trả nhà (`POST /move-out-handovers/contract/:id`). */
export const recordMoveOutHandover = (
  id: string,
  input: RecordMoveOutInput
): Promise<MoveOutHandover> => apiClient.post(handoverPath(id), input)

/** Máy chủ bọc mã miền ở `details.code` (409 khi chỉ số trả nhà nhỏ hơn lúc nhận nhà). */
export function isMeterRegressionError(error: unknown): boolean {
  if (!(error instanceof ApiClientError) || error.status !== 409) return false
  const details: unknown = error.body?.details
  return (
    typeof details === 'object' &&
    details !== null &&
    'code' in details &&
    details.code === 'METER_READING_REGRESSION'
  )
}

/** Chủ nhà sửa biên bản đã ghi: tạo bản mới, khách xác nhận lại (`PUT`). */
export const reviseMoveOutHandover = (
  id: string,
  input: RecordMoveOutInput
): Promise<MoveOutHandover> => apiClient.put(handoverPath(id), input)

export const confirmMoveOutHandover = (
  id: string,
  handoverHash: string
): Promise<MoveOutHandover> =>
  apiClient.post(`${handoverPath(id)}/confirm`, { handoverHash })

export const reportMoveOutDiscrepancy = (
  id: string,
  handoverHash: string,
  note: string
): Promise<MoveOutHandover> =>
  apiClient.post(`${handoverPath(id)}/discrepancy`, { handoverHash, note })

export const disputeMoveOutHandover = (
  id: string,
  note: string
): Promise<MoveOutHandover> =>
  apiClient.post(`${handoverPath(id)}/dispute`, { note })

export const respondToDepositStatement = (
  id: string,
  responses: LineResponseInput[]
): Promise<DepositStatement> =>
  apiClient.post(`${statementPath(id)}/respond`, { responses })

export const disputeDepositStatement = (
  id: string,
  note: string
): Promise<DepositStatement> =>
  apiClient.post(`${statementPath(id)}/dispute`, { note })

export const getUtilitySuggestions = (
  id: string,
  unpaidServiceMonths: number
): Promise<UtilitySuggestion> =>
  apiClient.get(
    `${statementPath(id)}/utility-suggestions?unpaidServiceMonths=${unpaidServiceMonths}`
  )

/** Lập hoặc thay toàn bộ dòng của bảng nháp; bảng không có dòng nghĩa là hoàn đủ cọc. */
export const saveDepositStatementDraft = (
  id: string,
  lines: DeductionLineInput[]
): Promise<DepositStatement> => apiClient.put(statementPath(id), { lines })

/** Chốt bảng và gửi cho khách, bắt đầu hạn phản hồi. */
export const submitDepositStatement = (id: string): Promise<DepositStatement> =>
  apiClient.post(`${statementPath(id)}/submit`, {})

/** Khai báo của chủ nhà; nền tảng không chuyển tiền và không kiểm chứng giao dịch. */
export const recordDepositRefund = (
  id: string,
  input: RefundInput
): Promise<DepositStatement> =>
  apiClient.post(`${statementPath(id)}/refunds`, input)

export const acknowledgeDepositRefund = (
  id: string,
  refundId: string
): Promise<DepositStatement> =>
  apiClient.post(
    `${statementPath(id)}/refunds/${enc(refundId)}/acknowledge`,
    {}
  )

/** Khách báo đã trả nhà; chủ nhà phải ghi biên bản trước `recordDueAt`. */
export interface MoveOutReturnNotice {
  returnedAt: string
  note: string | null
  recordDueAt: string
  overdueRemindedAt?: string | null
}

/** Khách báo đã trả nhà khi chủ nhà chưa ghi biên bản; không mở lại căn hộ. */
export const reportMoveOutReturned = (
  id: string,
  input: { returnedAt: string; note?: string }
): Promise<MoveOutReturnNotice> =>
  apiClient.post(`${handoverPath(id)}/returned-notice`, input)
