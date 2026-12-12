import {
  displayOrNotUpdated,
  getRentalApplicationStatusLabel,
} from '@/features/contracts/lib/contract-labels'
import type { MobileRentalApplication } from '@/features/rental-application/api/rental-application-api'
import type { RentalBill } from './types'

export type JourneyStepState = 'done' | 'active' | 'upcoming' | 'blocked'

export interface JourneyStepView {
  key: 'applied' | 'review' | 'contract'
  label: string
  state: JourneyStepState
}

export interface RentalJourneyView {
  id: string
  name: string
  statusLabel: string
  percent: number
  steps: JourneyStepView[]
  contractId: string | null
}

export interface ContractProgressFlags {
  depositPaid: boolean
  contractSigned: boolean
  firstMonthPaid: boolean
  handoverSigned: boolean
  leaseTerminated: boolean
}

/**
 * Trích xuất cờ tiến độ từ hợp đồng theo đúng quy tắc parity với web.
 */
export function progressFlags(
  contract?: {
    status: string
    signedByTenant?: boolean
    signedByLandlord?: boolean
  } | null
): ContractProgressFlags {
  const s = contract?.status
  const after = (list: string[]): boolean => !!s && list.includes(s)
  return {
    depositPaid: after([
      'deposit-paid',
      'awaiting-signature',
      'active',
      'completed',
      'terminated',
    ]),
    contractSigned:
      !!contract &&
      ((Boolean(contract.signedByTenant) &&
        Boolean(contract.signedByLandlord)) ||
        after(['active', 'completed', 'terminated'])),
    firstMonthPaid: after(['active', 'completed', 'terminated']),
    handoverSigned: after(['completed']),
    leaseTerminated: after(['terminated', 'completed']),
  }
}

/**
 * Tính phần trăm tiến độ hợp đồng (20%, 40%, 60%, 80%, 100%) khớp hoàn toàn với web.
 */
export function computeContractProgressPercent(
  flags: ContractProgressFlags
): number {
  if (flags.leaseTerminated || flags.handoverSigned) return 100
  if (flags.firstMonthPaid) return 80
  if (flags.contractSigned) return 60
  if (flags.depositPaid) return 40
  return 20
}

/**
 * Tạo danh sách hóa đơn từ hợp đồng theo quy tắc chung giữa web và mobile.
 */
export function contractName(c: {
  propertyTitle?: string
  contractCode: string
}): string {
  return c.propertyTitle || `Căn hộ ${c.contractCode}`
}

/** Hợp đồng đã hủy không tính vào hóa đơn, trừ khi người thuê chỉ có hợp đồng đã hủy. */
export function contractsForBills<T extends { status: string }>(
  contracts: readonly T[]
): T[] {
  const live = contracts.filter(c => c.status !== 'cancelled')
  return live.length > 0 ? live : [...contracts]
}

/** Hóa đơn thật từ `/payments?contractId=`; `waived` (được miễn) không tính là khoản phải trả. */
export function paymentsToBills(
  payments: readonly {
    _id: string
    type?: string
    amount: number
    description: string
    dueDate: string
    status: string
    txHash: string | null
  }[],
  c: { _id: string; contractCode: string; propertyTitle?: string }
): RentalBill[] {
  return payments
    .filter(p => p.status !== 'waived')
    .map(p => ({
      id: `PAY-${p.type ?? 'rent'}-${p._id}`,
      title: p.description || 'Khoản thanh toán',
      dueDate: p.dueDate,
      amount: p.amount,
      status: p.status === 'paid' ? ('paid' as const) : ('unpaid' as const),
      contractCode: c.contractCode,
      contractId: c._id,
      propertyName: contractName(c),
      ...(p.txHash ? { txHash: p.txHash } : {}),
    }))
}

export function contractToBills(c: {
  _id?: string
  propertyTitle?: string
  contractCode: string
  status: string
  startDate?: string
  deposit: number
  monthlyRent: number
  paymentDay?: number
  contractHash?: string | null
}): RentalBill[] {
  const bills: RentalBill[] = []

  const depositPaid = [
    'deposit-paid',
    'awaiting-signature',
    'active',
    'completed',
    'terminated',
  ].includes(c.status)

  bills.push({
    id: `BILL-DEP-${c.contractCode}`,
    title: 'Tiền đặt cọc giữ chỗ căn hộ',
    dueDate: c.startDate || new Date().toISOString().split('T')[0] || '',
    amount: c.deposit,
    status: depositPaid ? 'paid' : 'unpaid',
    contractCode: c.contractCode,
    ...(c._id ? { contractId: c._id } : {}),
    propertyName: contractName(c),
    ...(c.contractHash ? { txHash: c.contractHash } : {}),
  })

  if (['active', 'completed', 'terminated'].includes(c.status)) {
    const paymentDay = c.paymentDay || 1
    bills.push({
      id: `BILL-RENT-${c.contractCode}`,
      title: 'Tiền thuê nhà định kỳ',
      dueDate: `Ngày ${paymentDay} hàng tháng`,
      amount: c.monthlyRent,
      status: 'paid',
      contractCode: c.contractCode,
      ...(c._id ? { contractId: c._id } : {}),
      propertyName: contractName(c),
      ...(c.contractHash ? { txHash: c.contractHash } : {}),
    })
  }

  return bills
}

export interface MonthlyCostItem {
  key: string
  label: string
  amount: number
  color: string
}

/**
 * Lọc danh sách chi phí hàng tháng: chỉ lấy các khoản > 0, bỏ hằng số mẫu.
 */
export function buildMonthlyCostBreakdown(
  contract?: { status?: string; monthlyRent?: number; deposit?: number } | null,
  bills: RentalBill[] = []
): MonthlyCostItem[] {
  const items: MonthlyCostItem[] = []

  const isOngoing = contract?.status
    ? ['active', 'completed', 'terminated'].includes(contract.status)
    : bills.some(b => b.id.startsWith('BILL-RENT'))

  if (isOngoing) {
    const rentBill = bills.find(b => b.id.startsWith('BILL-RENT'))
    const rentAmount = contract?.monthlyRent ?? (rentBill ? rentBill.amount : 0)
    if (rentAmount > 0) {
      items.push({
        key: 'rent',
        label: 'Thuê',
        amount: rentAmount,
        color: '#C65A3A',
      })
    }
  }

  for (const b of bills) {
    if (b.id.startsWith('BILL-RENT') || b.id.startsWith('BILL-DEP')) continue
    if (b.amount > 0) {
      items.push({
        key: b.id,
        label: b.title.slice(0, 6),
        amount: b.amount,
        color: '#F2B66D',
      })
    }
  }

  return items
}

/** Hành trình thuê dựng từ hồ sơ thuê thật: gửi đơn, chủ nhà duyệt, hợp đồng. */
export function buildRentalJourneys(
  applications: readonly MobileRentalApplication[],
  titles: Readonly<Record<string, string | null>>,
  contractsById?: Readonly<
    Record<
      string,
      {
        status: string
        signedByTenant?: boolean
        signedByLandlord?: boolean
      }
    >
  >
): RentalJourneyView[] {
  return applications.map(app => {
    const contractId = app.contractId?.trim() || null
    const accepted = app.status === 'accepted'
    const rejected = app.status === 'rejected'
    const reviewState: JourneyStepState = accepted
      ? 'done'
      : rejected
        ? 'blocked'
        : 'active'
    const contractState: JourneyStepState = contractId ? 'active' : 'upcoming'
    const steps: JourneyStepView[] = [
      { key: 'applied', label: 'Đã gửi yêu cầu thuê', state: 'done' },
      {
        key: 'review',
        label: rejected ? 'Chủ nhà đã từ chối' : 'Chủ nhà duyệt yêu cầu',
        state: reviewState,
      },
      { key: 'contract', label: 'Hợp đồng thuê', state: contractState },
    ]

    let percent: number
    const matchedContract =
      contractId && contractsById ? contractsById[contractId] : null
    if (matchedContract) {
      percent = computeContractProgressPercent(progressFlags(matchedContract))
    } else {
      const doneCount = steps.filter(step => step.state === 'done').length
      percent = Math.round((doneCount / steps.length) * 100)
    }

    return {
      id: app._id,
      name: displayOrNotUpdated(titles[app.apartmentId]),
      statusLabel: getRentalApplicationStatusLabel(app.status),
      percent,
      steps,
      contractId,
    }
  })
}
