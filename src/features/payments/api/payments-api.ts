import { apiClient } from '@/shared/api/api-client'

export type PaymentProviderName =
  | 'mock-bank'
  | 'momo'
  | 'zalopay'
  | 'mocbank'
  | 'sepay'
  | 'techcombank'

export interface MobilePayment {
  _id: string
  contractId: string
  /** `rent` goes through `/bank/rent/init`; every other type is an invoice. */
  type?: string
  amount: number
  description: string
  dueDate: string
  status: 'unpaid' | 'paid' | 'overdue' | 'waived'
  txRef: string | null
  txHash: string | null
  ledgerStatus: 'not-required' | 'pending' | 'confirmed' | 'failed'
  /** Hóa đơn `rent` đang quá hạn: số ngày trễ tính đến hôm nay; còn lại `null`. */
  daysLate?: number | null
  /** Lãi tạm tính, chỉ để hiển thị; số chốt tính khi thanh toán. */
  accruedLateInterest?: number | null
  /** Hóa đơn `penalty`: dữ liệu lãi chậm trả đã chốt. */
  latePenalty?: {
    baseAmount: number
    ratePerYear: number
    daysLate: number
    dueDateKey: string
    paidDateKey: string
  } | null
  waiveReason?: string | null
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

export type ZalopayPaymentMethod = 'all' | 'card'

/** ZaloPay channel: gateway page or card entry (no amount limits). */
export interface ZalopayMethodOption {
  method: ZalopayPaymentMethod
  label: string
}

/** Gateways the backend allow-list exposes (no credentials). */
export interface MobilePaymentProviderOption {
  provider: PaymentProviderName
  label: string
  simulation: boolean
  /** MoMo (with limits) or ZaloPay (channel only). */
  methods?: MomoMethodOption[] | ZalopayMethodOption[]
}

/** Tenant's gateway choice; the server enforces the allow-list. */
export interface MobilePaymentChoice {
  provider?: PaymentProviderName
  /** Only sent when `provider` is MoMo. */
  momoMethod?: MomoPaymentMethod
  /** Only sent when `provider` is ZaloPay. */
  zalopayMethod?: ZalopayPaymentMethod
}

function mobileChoiceBody(choice: MobilePaymentChoice): {
  provider?: PaymentProviderName
  momoMethod?: MomoPaymentMethod
  zalopayMethod?: ZalopayPaymentMethod
  clientChannel: 'mobile'
} {
  if (!choice.provider) return { clientChannel: 'mobile' }
  if (choice.provider === 'zalopay' && choice.zalopayMethod) {
    return {
      provider: choice.provider,
      zalopayMethod: choice.zalopayMethod,
      clientChannel: 'mobile',
    }
  }
  return choice.provider === 'momo' && choice.momoMethod
    ? {
        provider: choice.provider,
        momoMethod: choice.momoMethod,
        clientChannel: 'mobile',
      }
    : { provider: choice.provider, clientChannel: 'mobile' }
}

/** `deposit` narrows the list to the gateways that can take a deposit. */
export async function getMobilePaymentProviders(
  purpose?: 'deposit'
): Promise<MobilePaymentProviderOption[]> {
  return apiClient.get<MobilePaymentProviderOption[]>(
    purpose
      ? `/bank/providers?purpose=${encodeURIComponent(purpose)}`
      : '/bank/providers'
  )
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

export async function getMobilePayments(
  contractId: string
): Promise<MobilePayment[]> {
  return apiClient.get<MobilePayment[]>(
    `/payments?contractId=${encodeURIComponent(contractId)}`
  )
}

/** Backend giới hạn 50 id mỗi request `contractIds`. */
const PAYMENTS_BATCH_SIZE = 50

/** Hóa đơn của nhiều hợp đồng: một request cho mỗi nhóm 50 id thay vì N request. */
export async function getMobilePaymentsBatch(
  contractIds: string[]
): Promise<MobilePayment[]> {
  const ids = [...new Set(contractIds)]
  const chunks: string[][] = []
  for (let i = 0; i < ids.length; i += PAYMENTS_BATCH_SIZE) {
    chunks.push(ids.slice(i, i + PAYMENTS_BATCH_SIZE))
  }
  const lists = await Promise.all(
    chunks.map(chunk =>
      apiClient.get<MobilePayment[]>(
        `/payments?contractIds=${chunk.map(encodeURIComponent).join(',')}`
      )
    )
  )
  return lists.flatMap(list => list ?? [])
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
    `/deposit-agreements/${encodeURIComponent(agreementId)}`
  )
}

export async function consentMobileDeposit(
  agreementId: string,
  expectedRevision: number,
  expectedContentHash: string
): Promise<MobileDepositAgreement> {
  return apiClient.post<MobileDepositAgreement>(
    `/deposit-agreements/${encodeURIComponent(agreementId)}/consent`,
    { expectedRevision, expectedContentHash }
  )
}

export async function getMobileDepositPaymentRequest(
  agreementId: string
): Promise<MobilePaymentInit | null> {
  return apiClient.get<MobilePaymentInit | null>(
    `/deposit-agreements/${encodeURIComponent(agreementId)}/payment-request`
  )
}

export async function getMobileDepositReceipt(agreementId: string): Promise<{
  receiptCode: string
  receiptHash: string
  paidAt: string
} | null> {
  return apiClient.get(
    `/deposit-agreements/${encodeURIComponent(agreementId)}/receipt`
  )
}

export async function initMobileSettlement(
  settlementId: string,
  choice: MobilePaymentChoice = {}
): Promise<MobilePaymentInit> {
  return apiClient.post('/bank/settlement/init', {
    settlementId,
    ...mobileChoiceBody(choice),
  })
}

/** Chủ nhà hoàn phần cọc còn lại qua Ví Mộc; người nhận là ví của khách thuê. */
export async function initMobileDepositRefund(
  contractId: string
): Promise<MobilePaymentInit> {
  return apiClient.post('/bank/deposit-refund/init', {
    contractId,
    clientChannel: 'mobile',
  })
}

export async function initMobileInvoice(
  paymentId: string,
  choice: MobilePaymentChoice = {}
): Promise<MobilePaymentInit> {
  return apiClient.post('/bank/invoice/init', {
    paymentId,
    ...mobileChoiceBody(choice),
  })
}

export async function updateMobileHandover(
  settlementId: string,
  input: {
    handedOverAt: string
    electricity: number
    water: number
    keyCount: number
    meterPhotos: { electricity: string[]; water: string[] }
    inventoryReference?: string
    notes?: string
  }
): Promise<unknown> {
  return apiClient.put(
    `/move-in-settlements/${encodeURIComponent(settlementId)}/handover`,
    input
  )
}

export async function confirmMobileHandover(
  settlementId: string,
  handoverHash: string,
  role: 'tenant' | 'landlord',
  discrepancyNote?: string
): Promise<unknown> {
  return apiClient.post(
    `/move-in-settlements/${encodeURIComponent(settlementId)}/handover/confirm`,
    {
      handoverHash,
      role,
      ...(discrepancyNote ? { discrepancyNote } : {}),
    }
  )
}

/** Khách thuê báo sai lệch cho bản biên bản hiện tại; chủ nhà sẽ sửa và gửi lại. */
export async function reportMobileHandoverDiscrepancy(
  settlementId: string,
  handoverHash: string,
  note: string
): Promise<unknown> {
  return apiClient.post(
    `/move-in-settlements/${encodeURIComponent(settlementId)}/handover/discrepancy`,
    { handoverHash, note }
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
