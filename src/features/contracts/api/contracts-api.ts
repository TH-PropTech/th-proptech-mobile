import { apiClient } from '@/shared/api/api-client'

export type MobileContractStatus =
  | 'draft'
  | 'deposit-pending'
  | 'deposit-paid'
  | 'awaiting-signature'
  | 'fully-signed-pending-deposit'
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

export interface MobileCanonicalArtifact {
  artifactId: string
  revision: number
  templateKey: string
  templateVersion: number
  artifactHash: string
  canonicalContentHash?: string | null
  contentType: 'application/pdf'
}

export interface MobileContractParty {
  id: string
  name: string
  role: 'tenant' | 'landlord'
  hasSigned: boolean
  signedAt?: string | null
  signatureHash?: string | null
  provider?: 'smartca' | 'platform-consent' | null
  providerTransactionId?: string | null
  certificateSerial?: string | null
  signatureAlgorithm?: string | null
  providerStatus?: 'pending' | 'signed' | 'rejected' | null
}

export interface MobileContractDocument {
  mode: 'draft' | 'locked'
  revision: number
  lockedAt: string | null
  lockedHash: string | null
  templateVersion: string | null
  canonicalArtifact?: MobileCanonicalArtifact | null
  integrity: 'not-locked' | 'valid' | 'mismatch' | 'unavailable'
}

export interface MobileContractView {
  contract: {
    id: string
    code: string
    status: MobileContractStatus
  }
  document: MobileContractDocument
  parties: {
    tenant: MobileContractParty
    landlord: MobileContractParty
  }
  actions: {
    canDownloadArtifact: boolean
    signingEligibility: {
      eligible: boolean
      reasonCode: string | null
      message: string | null
    }
  }
  executionPolicy: {
    policyId: string
    version: number
    strategy: 'DEPOSIT_FIRST' | 'SIGN_FIRST'
    depositConfirmed: boolean
    activationReady: boolean
    nextAction: string | null
  }
  access?: {
    canReadWorkspace: boolean
    canSign: boolean
    isOriginalParticipant: boolean
    isSuccessorOwner: boolean
  }
  ledger: {
    networkMode: 'simulation' | 'fabric'
    connectionState?: 'disabled' | 'connected' | 'unavailable'
    status: string
    txHash: string | null
  }
}

export type MobileSmartCaStatus =
  | 'pending'
  | 'pending-user-confirmation'
  | 'signed'
  | 'rejected'
  | 'expired'

export interface MobileSmartCaSigningSession {
  id?: string
  contractId: string
  signerId: string
  signerRole: 'tenant' | 'landlord'
  artifactHash: string
  providerTransactionId: string
  status: MobileSmartCaStatus
  confirmationUrl?: string | null
  certificateSerial?: string | null
  expiresAt: string
}

export async function getMobileContracts(): Promise<MobileContract[]> {
  return apiClient.get<MobileContract[]>('/contracts')
}

export async function getMobileContract(
  contractId: string
): Promise<MobileContract> {
  return apiClient.get<MobileContract>(`/contracts/${contractId}`)
}

export async function getMobileContractView(
  contractId: string
): Promise<MobileContractView> {
  return apiClient.get<MobileContractView>(`/contracts/${contractId}/view`)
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

export async function createMobileSmartCaSigningSession(
  contractId: string
): Promise<MobileSmartCaSigningSession> {
  return apiClient.post<MobileSmartCaSigningSession>(
    `/contracts/${contractId}/smartca/signing-sessions`,
    {}
  )
}

export async function pollMobileSmartCaSigningSession(
  contractId: string,
  sessionId: string
): Promise<MobileSmartCaSigningSession> {
  return apiClient.post<MobileSmartCaSigningSession>(
    `/contracts/${contractId}/smartca/signing-sessions/${sessionId}/poll`,
    {}
  )
}

export async function cancelMobileSmartCaSigningSession(
  contractId: string,
  sessionId: string
): Promise<MobileSmartCaSigningSession> {
  return apiClient.post<MobileSmartCaSigningSession>(
    `/contracts/${contractId}/smartca/signing-sessions/${sessionId}/cancel`,
    {}
  )
}
