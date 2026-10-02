import { apiClient } from '@/shared/api/api-client'

export interface MobilePayment {
  _id: string
  contractId: string
  amount: number
  description: string
  dueDate: string
  status: 'unpaid' | 'paid' | 'overdue'
  txRef: string | null
  txHash: string | null
  ledgerStatus: 'not-required' | 'pending' | 'confirmed' | 'failed'
}

export interface MobilePaymentInit {
  txRef: string
  amount: number
  description: string
  qrCode: string
  deepLink: string
  expiresAt: string
  status: 'pending'
  transferContent?: string
}

export interface MobileDepositAgreement {
  _id: string
  status: string
  amount: number
  contentRevision: number
  contentHash: string
  receiptCode?: string | null
  receiptHash?: string | null
  paidAt?: string | null
}

export interface MobileLinkedWallet {
  userId: string
  provider: 'mock-bank' | 'vnpay' | 'momo' | 'sepay' | 'techcombank'
  externalAccountRef: string
  status: 'linked' | 'unlinked'
  simulation: boolean
  balance: null
}

export async function getMobilePayments(
  contractId: string
): Promise<MobilePayment[]> {
  return apiClient.get<MobilePayment[]>(`/payments?contractId=${contractId}`)
}

export async function initMobileDeposit(
  depositAgreementId: string
): Promise<MobilePaymentInit> {
  return apiClient.post('/bank/deposit/init', { depositAgreementId })
}

export async function getMobileDepositAgreement(
  agreementId: string
): Promise<MobileDepositAgreement> {
  return apiClient.get<MobileDepositAgreement>(
    `/deposit-agreements/${agreementId}`
  )
}

export async function consentMobileDeposit(
  agreementId: string,
  expectedRevision: number,
  expectedContentHash: string
): Promise<MobileDepositAgreement> {
  return apiClient.post<MobileDepositAgreement>(
    `/deposit-agreements/${agreementId}/consent`,
    { expectedRevision, expectedContentHash }
  )
}

export async function getMobileDepositPaymentRequest(
  agreementId: string
): Promise<MobilePaymentInit | null> {
  return apiClient.get<MobilePaymentInit | null>(
    `/deposit-agreements/${agreementId}/payment-request`
  )
}

export async function getMobileDepositReceipt(agreementId: string): Promise<{
  receiptCode: string
  receiptHash: string
  paidAt: string
} | null> {
  return apiClient.get(`/deposit-agreements/${agreementId}/receipt`)
}

export async function initMobileSettlement(
  settlementId: string
): Promise<MobilePaymentInit> {
  return apiClient.post('/bank/settlement/init', { settlementId })
}

export async function updateMobileHandover(
  settlementId: string,
  input: {
    handedOverAt: string
    electricity: number
    water: number
    keyCount: number
    inventoryReference?: string
    notes?: string
  }
): Promise<unknown> {
  return apiClient.put(`/move-in-settlements/${settlementId}/handover`, input)
}

export async function confirmMobileHandover(
  settlementId: string,
  handoverHash: string,
  role: 'tenant' | 'landlord',
  discrepancyNote?: string
): Promise<unknown> {
  return apiClient.post(
    `/move-in-settlements/${settlementId}/handover/confirm`,
    {
      handoverHash,
      role,
      ...(discrepancyNote ? { discrepancyNote } : {}),
    }
  )
}

export async function initMobileRent(
  paymentId: string
): Promise<MobilePaymentInit> {
  return apiClient.post('/bank/rent/init', { paymentId })
}

export async function getMobileWallet(): Promise<MobileLinkedWallet> {
  return apiClient.get('/bank/wallet')
}

export async function linkMobileWallet(): Promise<MobileLinkedWallet> {
  return apiClient.post('/bank/wallet/link', {})
}
