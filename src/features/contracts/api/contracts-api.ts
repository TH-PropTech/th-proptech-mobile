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
  tenantId: string
  landlordId: string
  monthlyRent: number
  deposit: number
  startDate?: string | null
  endDate?: string | null
  signedByTenant: boolean
  signedByLandlord: boolean
  contractHash: string | null
  blockchainAddress: string | null
  ledgerStatus?: string | null
  ledgerNetworkMode?: 'simulation' | 'fabric' | null
  ledgerRecordedAt?: string | null
  flow?: MobileContractFlow | null
  /** Mã thỏa thuận cọc gắn với hợp đồng; `GET /contracts/:id` trả trường này, không có `depositDetails`. */
  depositAgreementId?: string | null
  depositDetails?: MobileContractDeposit | null
  financialSummary?: MobileFinancialSummary | null
  terminationRequestId?: string | null
  terminationEffectiveAt?: string | null
  /** Khách đã báo trả nhà mà chủ nhà chưa ghi biên bản. */
  moveOutReturnNotice?: { recordDueAt: string; returnedAt: string } | null
}

export interface MobileContractFlow {
  strategy?: 'DEPOSIT_FIRST' | 'SIGN_FIRST'
  activeStage?: string | null
  stages?: { key: string; status: string; label?: string }[]
  nextActions?: {
    action: string
    enabled: boolean
    label?: string
    reasonCode?: string | null
    stage?: string
  }[]
}

export interface MobileContractAmendmentSummary {
  id: string
  sequence: number
  status: string
  effectiveFrom: string
  tenantSigned: boolean
  landlordSigned: boolean
  ledgerStatus?: 'not-requested' | 'pending' | 'confirmed' | 'failed'
}

export interface MobileContractSection {
  id: string
  number: number
  title: string
  content: string
}

export interface MobileContractAnnex {
  id: string
  title: string
  description?: string
  required: boolean
}

export interface MobileContractDeposit {
  id?: string | null
  status: string
  amount?: number | null
  contentHash?: string | null
  contentRevision?: number | null
  paymentRequest?: MobilePaymentRequest | null
  receipt?: { receiptCode: string; receiptHash: string; paidAt: string } | null
}

export interface MobilePaymentRequest {
  invoiceCode: string
  total: number
  currency: 'VND'
  transferContent: string
  deepLink?: string | null
  expiresAt: string
  simulation: boolean
}

export interface MobileFinancialSummary {
  monthlyRent: number
  deposit: number
  paidTotal?: number
  outstandingTotal?: number
}

export interface MobileContractSettlement {
  id: string
  status: string
  total: number
  dueAt: string
  lines: { kind: string; amount: number; paymentId?: string | null }[]
  handover?: {
    revision: number
    /** Thời điểm nhận nhà; bản ghi cũ có thể thiếu. */
    handedOverAt?: string | null
    completedAt?: string | null
    handoverHash?: string | null
    meterPhotos?: { electricity: string[]; water: string[] } | null
    tenantConfirmation?: { at: string } | null
    landlordConfirmation?: { at: string } | null
    discrepancies?: { revision: number; note: string; at: string }[]
    completionReason?: string | null
  } | null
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
  sections?: MobileContractSection[]
  annexes?: MobileContractAnnex[]
  amendmentHistory?: MobileContractAmendmentSummary[]
}

export interface MobileContractExecutionPolicy {
  policyId: string
  version: number
  strategy: 'DEPOSIT_FIRST' | 'SIGN_FIRST'
  depositConfirmed: boolean
  activationReady: boolean
  nextAction: string | null
}

export interface MobileContractView {
  /** Thỏa thuận cọc của hợp đồng, tính từ `GET /contracts/:id/view`; null khi hợp đồng không có cọc. */
  deposit?: { agreementId?: string | null } | null
  contract: {
    id: string
    code: string
    status: MobileContractStatus
    executionPolicy: MobileContractExecutionPolicy
  }
  document: MobileContractDocument
  parties: {
    tenant: MobileContractParty
    landlord: MobileContractParty
  }
  actions: {
    canDownloadArtifact: boolean
    /** Chủ nhà còn được khóa nội dung (hợp đồng nháp, chưa khóa). */
    canLockContent?: boolean
    /** Nội dung đã khóa nhưng chưa có bản PDF chuẩn. */
    canLockArtifact?: boolean
    /** Hợp đồng chưa có hiệu lực, cọc chưa ghi nhận: bên tham gia được hủy. */
    canCancel?: boolean
    /** Đang hiệu lực, hoặc đã ký đủ nhưng cọc chưa ghi nhận: được chấm dứt. */
    canTerminate?: boolean
    signingEligibility: {
      eligible: boolean
      reasonCode: string | null
      message: string | null
    }
  }
  access?: {
    canReadWorkspace: boolean
    canSign: boolean
    isOriginalParticipant: boolean
  }
  ledger: {
    networkMode: 'simulation' | 'fabric'
    connectionState?: 'disabled' | 'connected' | 'unavailable'
    status: string
    txHash: string | null
  }
  /** Quyết toán nhận nhà kèm biên bản; `GET /contracts/:id` không trả trường này. */
  settlement?: MobileContractSettlement | null
}

export type MobileSmartCaStatus =
  | 'pending'
  | 'pending-user-confirmation'
  | 'signed'
  | 'rejected'
  | 'expired'
  | 'cancelled'

export interface MobileSmartCaCertificate {
  serialNumber: string
  /** VNPT service type: `SMARTCA` is the ordinary certificate, `ESEAL` the integrated one. */
  serviceType?: string
  subject?: string
  issuer?: string
  validFrom?: string
  validTo?: string
}

export interface MobileSmartCaCertificateList {
  certificates: MobileSmartCaCertificate[]
}

export interface MobileSmartCaSigningInput {
  idempotencyKey: string
  certificateSerial?: string
}

export interface MobileSmartCaV2SigningInput {
  password: string
  otp: string
  idempotencyKey?: string
  certificateSerial?: string
}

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
  documentId?: string | null
  expiresAt: string
}

export async function getMobileContracts(): Promise<MobileContract[]> {
  return apiClient.get<MobileContract[]>('/contracts')
}

export async function getMobileContract(
  contractId: string
): Promise<MobileContract> {
  return apiClient.get<MobileContract>(
    `/contracts/${encodeURIComponent(contractId)}`
  )
}

export async function getMobileContractView(
  contractId: string
): Promise<MobileContractView> {
  return apiClient.get<MobileContractView>(
    `/contracts/${encodeURIComponent(contractId)}/view`
  )
}

/** Khóa nội dung hợp đồng ở bản sửa đổi đang xem; sai bản thì backend trả 409. */
export async function lockMobileContractContent(
  contractId: string,
  expectedRevision: number
): Promise<MobileContract> {
  return apiClient.post<MobileContract>(
    `/contracts/${encodeURIComponent(contractId)}/lock-content`,
    { expectedRevision }
  )
}

/** Hủy hợp đồng chưa có hiệu lực (qua thỏa thuận đặt cọc chưa thanh toán). */
export async function cancelMobileContractBeforeActive(
  depositAgreementId: string,
  reason: string
): Promise<unknown> {
  return apiClient.post<unknown>(
    `/deposit-agreements/${encodeURIComponent(depositAgreementId)}/cancel`,
    { reason }
  )
}

/** Chủ nhà kết thúc hợp đồng sau khi trả nhà và hoàn cọc xong; căn hộ được mở lại. */
export async function completeMobileContract(
  contractId: string
): Promise<MobileContract> {
  return apiClient.post<MobileContract>(
    `/contracts/${encodeURIComponent(contractId)}/complete`,
    {}
  )
}

/** Dựng bản PDF chuẩn từ nội dung đã khóa và khóa bản PDF (idempotent). */
export async function renderAndLockMobileContractArtifact(
  contractId: string
): Promise<unknown> {
  return apiClient.post<unknown>(
    `/contracts/${encodeURIComponent(contractId)}/artifacts/render-lock`,
    {}
  )
}

export async function verifyMobileContract(
  contractId: string
): Promise<MobileContractIntegrity> {
  return apiClient.get<MobileContractIntegrity>(
    `/contracts/${encodeURIComponent(contractId)}/verify`
  )
}

export async function issueMobileSigningGrant(
  contractId: string,
  biometricGrantId: string,
  otpSessionId: string
): Promise<{ grantId: string; expiresAt: string }> {
  return apiClient.post(
    `/contracts/${encodeURIComponent(contractId)}/signing-grant`,
    {
      biometricGrantId,
      otpSessionId,
    }
  )
}

export async function signMobileContract(
  contractId: string,
  signingGrantId: string
): Promise<MobileContract> {
  return apiClient.put(`/contracts/${encodeURIComponent(contractId)}/sign`, {
    signingGrantId,
  })
}

export async function downloadMobileContract(
  contractId: string,
  format: 'pdf' | 'docx' = 'pdf'
): Promise<Blob> {
  return apiClient.getBlob(
    `/contracts/${encodeURIComponent(contractId)}/pdf?format=${encodeURIComponent(format)}`
  )
}

export async function createMobileSmartCaSigningSession(
  contractId: string,
  input?: MobileSmartCaSigningInput
): Promise<MobileSmartCaSigningSession> {
  return apiClient.post<MobileSmartCaSigningSession>(
    `/contracts/${encodeURIComponent(contractId)}/smartca/signing-sessions`,
    input ?? {}
  )
}

/** Ký trực tiếp bằng mật khẩu + OTP VNPT SmartCA (luồng v2, không cần mở app). */
export async function submitMobileSmartCaV2Sign(
  contractId: string,
  input: MobileSmartCaV2SigningInput
): Promise<MobileSmartCaSigningSession> {
  return apiClient.post<MobileSmartCaSigningSession>(
    `/contracts/${encodeURIComponent(contractId)}/smartca/sign-v2`,
    {
      smartCaPassword: input.password,
      smartCaOtp: input.otp,
      ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
      ...(input.certificateSerial
        ? { certificateSerial: input.certificateSerial }
        : {}),
    },
    // VNPT answers only after the signer's OTP is checked, often later than the 15 s default.
    { timeoutMs: 45_000 }
  )
}

export async function getMobileSmartCaCertificates(
  contractId: string
): Promise<MobileSmartCaCertificateList> {
  return apiClient.get<MobileSmartCaCertificateList>(
    `/contracts/${encodeURIComponent(contractId)}/smartca/certificates`
  )
}

export async function getMobileSmartCaSigningSession(
  contractId: string,
  sessionId: string
): Promise<MobileSmartCaSigningSession> {
  return apiClient.get<MobileSmartCaSigningSession>(
    `/contracts/${encodeURIComponent(contractId)}/smartca/signing-sessions/${encodeURIComponent(sessionId)}`
  )
}

export async function pollMobileSmartCaSigningSession(
  contractId: string,
  sessionId: string
): Promise<MobileSmartCaSigningSession> {
  return apiClient.post<MobileSmartCaSigningSession>(
    `/contracts/${encodeURIComponent(contractId)}/smartca/signing-sessions/${encodeURIComponent(sessionId)}/poll`,
    {}
  )
}

export async function cancelMobileSmartCaSigningSession(
  contractId: string,
  sessionId: string
): Promise<MobileSmartCaSigningSession> {
  return apiClient.post<MobileSmartCaSigningSession>(
    `/contracts/${encodeURIComponent(contractId)}/smartca/signing-sessions/${encodeURIComponent(sessionId)}/cancel`,
    {}
  )
}

export type MobileSigningMethodId =
  | 'smartca_v1'
  | 'smartca_v2'
  | 'biometric_smart_otp'
  | 'dev_sign'

export interface MobileSigningMethod {
  id: MobileSigningMethodId
  label: string
  description: string
  available: boolean
  reason?: string
  inputs: string[]
}

/** Danh sách phương thức ký do backend cấu hình (nguồn sự thật cho UI). */
export async function getMobileSigningMethods(
  contractId: string
): Promise<MobileSigningMethod[]> {
  return apiClient.get<MobileSigningMethod[]>(
    `/contracts/${encodeURIComponent(contractId)}/signing-methods`
  )
}

/** Dev/test: ký bỏ qua SmartCA (backend phải bật ENABLE_TEST_SIGN_BYPASS). */
export async function testSignMobileContract(
  contractId: string
): Promise<MobileContract> {
  return apiClient.post<MobileContract>(
    `/contracts/${encodeURIComponent(contractId)}/test-sign`,
    {}
  )
}
