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

export const acknowledgeDepositRefund = (
  id: string,
  refundId: string
): Promise<DepositStatement> =>
  apiClient.post(
    `${statementPath(id)}/refunds/${enc(refundId)}/acknowledge`,
    {}
  )
