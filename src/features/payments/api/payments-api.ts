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
