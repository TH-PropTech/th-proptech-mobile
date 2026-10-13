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
  linkedAt: string | null
}

export type MobileWalletStatementItemType = 'payout' | 'platform-fee'

export interface MobileWalletStatementItem {
  type: MobileWalletStatementItemType
  amount: number
  refType: string
  refId: string
  contractId: string | null
  description: string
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
  items: MobileWalletStatementItem[]
}> {
  return apiClient.get<{ items: MobileWalletStatementItem[] }>(
    '/wallet/transactions?limit=5'
  )
}
