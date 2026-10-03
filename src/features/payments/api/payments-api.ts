import { apiClient } from '@/shared/api/api-client'

export type PaymentProviderName =
  | 'mock-bank'
  | 'vnpay'
  | 'momo'
  | 'zalopay'
  | 'sepay'
  | 'techcombank'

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
  provider?: PaymentProviderName
  txRef: string
  amount: number
  description: string
  qrCode: string
  deepLink: string
  expiresAt: string
  status: 'pending'
  transferContent?: string
}

export type MomoPaymentMethod = 'wallet' | 'atm' | 'card'

/** MoMo payment method with its per-order VND limits (from the backend). */
export interface MomoMethodOption {
  method: MomoPaymentMethod
  label: string
  minAmount: number
  maxAmount: number
}

/** Gateways the backend allow-list exposes (no credentials). */
export interface MobilePaymentProviderOption {
  provider: PaymentProviderName
  label: string
  simulation: boolean
  /** MoMo only. */
  methods?: MomoMethodOption[]
}

/** Tenant's gateway choice; the server enforces the allow-list. */
export interface MobilePaymentChoice {
  provider?: PaymentProviderName
  /** Only sent when `provider` is MoMo. */
  momoMethod?: MomoPaymentMethod
}

function mobileChoiceBody(choice: MobilePaymentChoice): {
  provider?: PaymentProviderName
  momoMethod?: MomoPaymentMethod
  clientChannel: 'mobile'
} {
  if (!choice.provider) return { clientChannel: 'mobile' }
  return choice.provider === 'momo' && choice.momoMethod
    ? {
        provider: choice.provider,
        momoMethod: choice.momoMethod,
        clientChannel: 'mobile',
      }
    : { provider: choice.provider, clientChannel: 'mobile' }
}

export async function getMobilePaymentProviders(): Promise<
  MobilePaymentProviderOption[]
> {
  return apiClient.get<MobilePaymentProviderOption[]>('/bank/providers')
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
  provider: PaymentProviderName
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
  depositAgreementId: string,
  choice: MobilePaymentChoice = {}
): Promise<MobilePaymentInit> {
  return apiClient.post('/bank/deposit/init', {
    depositAgreementId,
    ...mobileChoiceBody(choice),
  })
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
  paymentId: string,
  choice: MobilePaymentChoice = {}
): Promise<MobilePaymentInit> {
  return apiClient.post('/bank/rent/init', {
    paymentId,
    ...mobileChoiceBody(choice),
  })
}

export async function getMobileWallet(): Promise<MobileLinkedWallet> {
  return apiClient.get('/bank/wallet')
}

export async function linkMobileWallet(): Promise<MobileLinkedWallet> {
  return apiClient.post('/bank/wallet/link', {})
}
