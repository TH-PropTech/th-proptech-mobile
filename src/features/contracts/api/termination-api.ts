import { apiClient } from '@/shared/api/api-client'

export type TerminationMode = 'agreement' | 'unilateral'
export type TerminationRole = 'tenant' | 'landlord'
export type TerminationStatus =
  | 'pending-counterparty'
  | 'accepted'
  | 'rejected'
  | 'cancelled'
  | 'delivered'
  | 'effective'
export type TerminationResponseKind =
  | 'accepted'
  | 'rejected'
  | 'acknowledged'
  | 'objection'

export interface TerminationGround {
  code: string
  citation: string
  description: string
}

export interface TerminationResponse {
  kind: TerminationResponseKind
  note?: string
  at: string
  signatureHash?: string
}

export interface TerminationRequest {
  _id: string
  contractId: string
  mode: TerminationMode
  initiatorRole: TerminationRole
  initiatorId: string
  counterpartyId: string
  groundCode: string
  reason: string
  attachments: string[]
  effectiveDate: string
  noticeDaysApplied: number | null
  status: TerminationStatus
  deliveredAt: string | null
  response: TerminationResponse | null
  documentHash: string
  createdAt: string
  updatedAt: string
}

export interface CreateTerminationInput {
  mode: TerminationMode
  groundCode: string
  reason: string
  /** Ngày dạng YYYY-MM-DD. */
  effectiveDate: string
  attachments?: string[]
  idempotencyKey: string
  /** Người gửi ký xác nhận ở bước 3 của wizard; backend từ chối nếu thiếu. */
  confirmSignature: true
}

/** Các request còn mở theo backend (D1 `OPEN`). */
const OPEN_TERMINATION_STATUSES: readonly TerminationStatus[] = [
  'pending-counterparty',
  'accepted',
  'delivered',
]

export function isTerminationOpen(request: TerminationRequest): boolean {
  return OPEN_TERMINATION_STATUSES.includes(request.status)
}

const base = (contractId: string): string =>
  `/contracts/${encodeURIComponent(contractId)}/termination-requests`

const one = (contractId: string, requestId: string): string =>
  `${base(contractId)}/${encodeURIComponent(requestId)}`

export function getTerminationGrounds(
  contractId: string
): Promise<TerminationGround[]> {
  return apiClient.get<TerminationGround[]>(
    `/contracts/${encodeURIComponent(contractId)}/termination-grounds`
  )
}

export function getTerminationRequests(
  contractId: string
): Promise<TerminationRequest[]> {
  return apiClient.get<TerminationRequest[]>(base(contractId))
}

export function createTerminationRequest(
  contractId: string,
  input: CreateTerminationInput
): Promise<TerminationRequest> {
  return apiClient.post<TerminationRequest>(base(contractId), input)
}

/** `signatureHash` phải bằng `documentHash` của yêu cầu (như ký phụ lục). */
export function acceptTerminationRequest(
  contractId: string,
  requestId: string,
  signatureHash: string
): Promise<TerminationRequest> {
  return apiClient.post<TerminationRequest>(
    `${one(contractId, requestId)}/accept`,
    { signatureHash }
  )
}

export function rejectTerminationRequest(
  contractId: string,
  requestId: string,
  note: string
): Promise<TerminationRequest> {
  return apiClient.post<TerminationRequest>(
    `${one(contractId, requestId)}/reject`,
    { note }
  )
}

export function cancelTerminationRequest(
  contractId: string,
  requestId: string
): Promise<TerminationRequest> {
  return apiClient.post<TerminationRequest>(
    `${one(contractId, requestId)}/cancel`,
    {}
  )
}

export function acknowledgeTerminationRequest(
  contractId: string,
  requestId: string
): Promise<TerminationRequest> {
  return apiClient.post<TerminationRequest>(
    `${one(contractId, requestId)}/acknowledge`,
    {}
  )
}

export function objectTerminationRequest(
  contractId: string,
  requestId: string,
  note: string
): Promise<TerminationRequest> {
  return apiClient.post<TerminationRequest>(
    `${one(contractId, requestId)}/object`,
    { note }
  )
}

export function downloadTerminationPdf(
  contractId: string,
  requestId: string
): Promise<Blob> {
  return apiClient.getBlob(`${one(contractId, requestId)}/pdf`)
}
