import { apiClient } from '@/shared/api/api-client'

export type ChangeRequestStatus =
  | 'pending-counterparty'
  | 'applied'
  | 'rejected'
  | 'cancelled'
  | 'expired'

export interface ChangeRequestChange {
  field: string
  before: unknown
  after: unknown
}

export interface ContractChangeRequest {
  _id: string
  contractId: string
  sequence: number
  status: ChangeRequestStatus
  requestedBy: string
  requestedRole: 'tenant' | 'landlord'
  changes: ChangeRequestChange[]
  reason: string
  decisionReason?: string | null
  expiresAt: string
}

export interface ContractChangeRequestList {
  commercialRevision: number
  locked: boolean
  items: ContractChangeRequest[]
}

const basePath = (contractId: string): string =>
  `/contracts/${contractId}/change-requests`

export function getChangeRequests(
  contractId: string
): Promise<ContractChangeRequestList> {
  return apiClient.get<ContractChangeRequestList>(basePath(contractId))
}

export function acceptChangeRequest(
  contractId: string,
  requestId: string
): Promise<ContractChangeRequest> {
  return apiClient.post<ContractChangeRequest>(
    `${basePath(contractId)}/${requestId}/accept`,
    {}
  )
}

export function rejectChangeRequest(
  contractId: string,
  requestId: string,
  reason: string
): Promise<ContractChangeRequest> {
  return apiClient.post<ContractChangeRequest>(
    `${basePath(contractId)}/${requestId}/reject`,
    { reason }
  )
}

export function cancelChangeRequest(
  contractId: string,
  requestId: string,
  reason: string
): Promise<ContractChangeRequest> {
  return apiClient.post<ContractChangeRequest>(
    `${basePath(contractId)}/${requestId}/cancel`,
    { reason }
  )
}
