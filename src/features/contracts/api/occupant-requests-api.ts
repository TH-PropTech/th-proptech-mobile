import { apiClient } from '@/shared/api/api-client'

export type OccupantRequestStatus =
  | 'pending-landlord'
  | 'pending-tenant'
  | 'agreed'
  | 'rejected'

export interface OccupantRequestPerson {
  fullName: string
  birthYear: number
  relationship: string
}

export interface OccupantRequest {
  _id: string
  contractId: string
  occupants: OccupantRequestPerson[]
  moveInDate: string
  reason: string
  proposedSurcharge: number
  counterSurcharge?: number | null
  agreedSurcharge?: number | null
  status: OccupantRequestStatus
  decisionReason?: string | null
  createdAt: string
}

export interface OccupantRequestList {
  currentOccupants: number
  maxOccupants: number | null
  openRequest: OccupantRequest | null
  requests: OccupantRequest[]
}

export interface CreateOccupantRequestInput {
  occupants: (OccupantRequestPerson & { idPhotoUrls: string[] })[]
  moveInDate: string
  reason: string
  proposedSurcharge: number
}

const basePath = (contractId: string): string =>
  `/contracts/${encodeURIComponent(contractId)}/occupant-requests`

export const getOccupantRequests = (
  contractId: string
): Promise<OccupantRequestList> => apiClient.get(basePath(contractId))

export const createOccupantRequest = (
  contractId: string,
  input: CreateOccupantRequestInput
): Promise<OccupantRequest> => apiClient.post(basePath(contractId), input)

export const respondToOccupantCounter = (
  contractId: string,
  requestId: string,
  accept: boolean
): Promise<OccupantRequest> =>
  apiClient.post(
    `${basePath(contractId)}/${encodeURIComponent(requestId)}/counter-response`,
    { accept }
  )
