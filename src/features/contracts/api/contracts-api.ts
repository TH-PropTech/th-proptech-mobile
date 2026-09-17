import { apiClient } from '@/shared/api/api-client'

export type MobileContractStatus =
  | 'draft'
  | 'deposit-pending'
  | 'deposit-paid'
  | 'awaiting-signature'
  | 'active'
  | 'terminated'
  | 'cancelled'
  | 'completed'

export interface MobileContract {
  _id: string
  contractCode: string
  propertyTitle: string
  status: MobileContractStatus
  monthlyRent: number
  deposit: number
  signedByTenant: boolean
  signedByLandlord: boolean
  contractHash: string | null
  blockchainAddress: string | null
  ledgerStatus?: string | null
  ledgerNetworkMode?: 'simulation' | 'fabric' | null
  ledgerRecordedAt?: string | null
}

export interface MobileContractIntegrity {
  isValid: boolean | null
  verificationStatus?: 'valid' | 'invalid' | 'not-recorded' | 'unavailable'
  currentHash: string
  storedHash: string | null
  blockchainAddress: string | null
  onChain: unknown
}

export async function getMobileContracts(): Promise<MobileContract[]> {
  return apiClient.get<MobileContract[]>('/contracts')
}

export async function getMobileContract(
  contractId: string
): Promise<MobileContract> {
  return apiClient.get<MobileContract>(`/contracts/${contractId}`)
}

export async function verifyMobileContract(
  contractId: string
): Promise<MobileContractIntegrity> {
  return apiClient.get<MobileContractIntegrity>(
    `/contracts/${contractId}/verify`
  )
}

export async function issueMobileSigningGrant(
  contractId: string,
  biometricGrantId: string,
  otpSessionId: string
): Promise<{ grantId: string; expiresAt: string }> {
  return apiClient.post(`/contracts/${contractId}/signing-grant`, {
    biometricGrantId,
    otpSessionId,
  })
}

export async function signMobileContract(
  contractId: string,
  signingGrantId: string
): Promise<MobileContract> {
  return apiClient.put(`/contracts/${contractId}/sign`, { signingGrantId })
}

export async function downloadMobileContract(
  contractId: string,
  format: 'pdf' | 'docx' = 'pdf'
): Promise<Blob> {
  return apiClient.getBlob(`/contracts/${contractId}/pdf?format=${format}`)
}
