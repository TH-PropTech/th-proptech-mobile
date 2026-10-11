import { apiClient } from '@/shared/api/api-client'

export interface MobileWalletBank {
  code: string
  name: string
}

export interface MobileWallet {
  userId: string
  status: 'linked' | 'unlinked'
  simulation: boolean
  bank: MobileWalletBank | null
  accountHolder: string | null
  accountNumberMasked: string | null
  balance: number
  totalReceived: number
  totalFeesPaid: number
  linkedAt: string | null
}

export type MobileWalletTransactionType =
  | 'payout-credit'
  | 'platform-fee-debit'
  | 'platform-fee-refund'

export interface MobileWalletTransaction {
  _id: string
  type: MobileWalletTransactionType
  amount: number
  balanceAfter: number
  createdAt: string
}

export interface MobileLinkWalletInput {
  bankCode: string
  accountNumber: string
  accountHolder: string
}

export async function getMobileWallet(): Promise<MobileWallet> {
  return apiClient.get<MobileWallet>('/wallet')
}

export async function getMobileWalletBanks(): Promise<MobileWalletBank[]> {
  return apiClient.get<MobileWalletBank[]>('/wallet/banks')
}

export async function linkMobileWallet(
  input: MobileLinkWalletInput
): Promise<MobileWallet> {
  return apiClient.post<MobileWallet>('/wallet/link', input)
}

export async function getMobileWalletTransactions(): Promise<{
  items: MobileWalletTransaction[]
}> {
  return apiClient.get<{ items: MobileWalletTransaction[] }>(
    '/wallet/transactions?limit=5'
  )
}
