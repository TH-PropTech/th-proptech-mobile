import { apiClient } from '@/shared/api/api-client'
import { formatDateTime as sharedFormatDateTime } from '@/shared/lib/format'
import { progressFlags } from '@/screens/profile/rental-journey'
import {
  getMobileContracts,
  type MobileContract,
} from '@/features/contracts/api/contracts-api'
import {
  getMobilePayments,
  type MobilePayment,
} from '@/features/payments/api/payments-api'
import type { AppRole } from '@/domain/role'
import type {
  BlockchainRecord,
  Booking,
  Contract,
  JourneyStep,
  Payment,
  UserProfile,
} from '@/domain/types'

export interface JourneyData {
  steps: JourneyStep[]
  bookings: Booking[]
  contracts: Contract[]
  activeContract: Contract | null
  payments: Payment[]
  blockchainRecords: BlockchainRecord[]
}

interface ApiBookingItem {
  _id?: string
  id?: string
  apartmentId?: string
  apartmentTitle?: string
  visitAt?: string
  method?: Booking['method']
  status?: Booking['status']
  consultantId?: string
}

interface StepDef {
  id: string
  label: string
  description: string
  done: boolean
  dueAt?: string
}

const formatDateTime = (iso?: string | null): string =>
  iso ? sharedFormatDateTime(iso) : ''

const formatDate = (iso?: string | null): string =>
  iso ? new Date(iso).toLocaleDateString('vi-VN') : ''

/** Bước đầu tiên chưa xong là bước hiện tại; các bước sau là sắp tới. */
function sequence(defs: StepDef[]): JourneyStep[] {
  const currentIndex = defs.findIndex(d => !d.done)
  return defs.map((d, index) => ({
    id: d.id,
    label: d.label,
    description: d.description,
    status: d.done
      ? ('completed' as const)
      : index === currentIndex
        ? ('current' as const)
        : ('upcoming' as const),
    ...(d.dueAt ? { dueAt: d.dueAt } : {}),
  }))
}

export function mapBooking(item: ApiBookingItem): Booking {
  return {
    id: item._id || item.id || '',
    propertyId: item.apartmentId || '',
    propertyTitle: item.apartmentTitle || 'Căn hộ',
    visitAt: formatDateTime(item.visitAt),
    method: item.method || 'onsite',
    status: item.status || 'pending',
    consultant: item.consultantId || 'Đang phân công',
  }
}

export function mapContract(c: MobileContract): Contract {
  return {
    id: c._id,
    code: c.contractCode,
    propertyTitle: c.propertyTitle,
    monthlyRent: c.monthlyRent,
    deposit: c.deposit,
    status: c.status === 'active' ? 'active' : 'awaiting-signature',
    signedByTenant: c.signedByTenant,
    ...(c.blockchainAddress ? { blockchainAddress: c.blockchainAddress } : {}),
  }
}

export function mapPayment(p: MobilePayment): Payment {
  return {
    id: p._id,
    title: p.description,
    amount: p.amount,
    dueDate: formatDate(p.dueDate),
    status: p.status === 'paid' || p.status === 'waived' ? 'paid' : 'due',
    ...(p.txHash ? { transactionHash: p.txHash } : {}),
  }
}

function buildRecords(
  contracts: MobileContract[],
  payments: MobilePayment[]
): BlockchainRecord[] {
  const records: BlockchainRecord[] = []
  for (const c of contracts) {
    if (!c.contractHash) continue
    records.push({
      id: `ctr-${c._id}`,
      event: 'CONTRACT_RECORDED',
      timestamp: formatDateTime(c.ledgerRecordedAt),
      hash: c.contractHash,
      status: c.ledgerStatus === 'confirmed' ? 'verified' : 'pending',
    })
  }
  for (const p of payments) {
    if (!p.txHash) continue
    records.push({
      id: `pay-${p._id}`,
      event: 'PAYMENT_RECORDED',
      timestamp: formatDateTime(p.dueDate),
      hash: p.txHash,
      status: p.ledgerStatus === 'confirmed' ? 'verified' : 'pending',
    })
  }
  return records
}

/** Hợp đồng đang theo dõi: ưu tiên hợp đồng đang chọn (nếu chưa hủy), fallback bản mới nhất chưa bị huỷ. */
function pickActive(
  contracts: MobileContract[],
  selectedContractId?: string | null
): MobileContract | undefined {
  if (selectedContractId) {
    const matched = contracts.find(
      c => c._id === selectedContractId && c.status !== 'cancelled'
    )
    if (matched) return matched
  }
  return contracts.find(c => c.status !== 'cancelled')
}

export function buildJourney(
  role: AppRole,
  input: {
    kycStatus: UserProfile['kycStatus']
    bookings: Booking[]
    contracts: MobileContract[]
    payments: MobilePayment[]
    selectedContractId?: string | null | undefined
  }
): JourneyData {
  const active = pickActive(input.contracts, input.selectedContractId)
  const flags = progressFlags(active)
  const relevantPayments = active
    ? input.payments.filter(p => !p.contractId || p.contractId === active._id)
    : input.payments
  const unpaidDue = relevantPayments
    .filter(p => p.status !== 'paid' && p.status !== 'waived')
    .map(p => p.dueDate)
    .sort()[0]
  const kycDone = input.kycStatus === 'verified'
  const visited =
    Boolean(active) ||
    input.bookings.some(
      b => b.status === 'confirmed' || b.status === 'completed'
    )

  const defs: StepDef[] =
    role === 'tenant'
      ? [
          {
            id: 'kyc',
            label: 'Xác minh danh tính',
            description: kycDone
              ? 'Hồ sơ đã được đối soát.'
              : 'Hoàn tất xác thực danh tính để tiếp tục.',
            done: kycDone,
          },
          {
            id: 'visit',
            label: 'Xem căn hộ',
            description: visited
              ? 'Lịch xem nhà đã hoàn tất.'
              : 'Đặt lịch và chờ chủ nhà xác nhận.',
            done: visited,
          },
          {
            id: 'deposit',
            label: 'Đặt cọc',
            description: 'Thanh toán cọc giữ chỗ.',
            done: flags.depositPaid,
            ...(unpaidDue && !flags.depositPaid ? { dueAt: unpaidDue } : {}),
          },
          {
            id: 'contract',
            label: 'Ký hợp đồng',
            description: 'Hợp đồng mở sau khi xác nhận cọc.',
            done: flags.contractSigned,
          },
          {
            id: 'payment',
            label: 'Thanh toán',
            description: 'Theo dõi hóa đơn tiền thuê hàng tháng.',
            done: flags.firstMonthPaid,
          },
          {
            id: 'handover',
            label: 'Nhận nhà',
            description: 'Kiểm tra hiện trạng thiết bị và ký số nhận phòng.',
            done: flags.handoverSigned,
          },
        ]
      : [
          {
            id: 'kyc',
            label: 'Xác minh danh tính',
            description: kycDone
              ? 'Hồ sơ chủ sở hữu đã được đối soát.'
              : 'Hoàn tất xác thực danh tính chủ nhà.',
            done: kycDone,
          },
          {
            id: 'booking',
            label: 'Duyệt lịch hẹn',
            description: 'Có lịch hẹn mới từ khách thuê cần phê duyệt.',
            done:
              Boolean(active) ||
              (input.bookings.length > 0 &&
                input.bookings.every(b => b.status !== 'pending')),
          },
          {
            id: 'deposit',
            label: 'Nhận cọc',
            description: 'Khách thuê chuyển cọc giữ chỗ cho chủ nhà.',
            done: flags.depositPaid,
          },
          {
            id: 'contract',
            label: 'Ký hợp đồng',
            description: 'Soạn hợp đồng và thực hiện ký số hai bên.',
            done: flags.contractSigned,
          },
          {
            id: 'payment',
            label: 'Nhận tiền thuê',
            description: 'Theo dõi hóa đơn tiền thuê hàng tháng.',
            done: flags.firstMonthPaid,
          },
          {
            id: 'handover',
            label: 'Bàn giao nhà',
            description:
              'Xác nhận hiện trạng thiết bị trước khi giao chìa khóa cho khách.',
            done: flags.handoverSigned,
          },
        ]

  return {
    steps: sequence(defs),
    bookings: input.bookings,
    contracts: input.contracts.map(mapContract),
    activeContract: active ? mapContract(active) : null,
    payments: input.payments.map(mapPayment),
    blockchainRecords: buildRecords(input.contracts, input.payments),
  }
}

/** Khách thuê hủy lịch hẹn của mình (Backend chỉ nhận lịch còn chờ hoặc đã xác nhận). */
export async function cancelBooking(bookingId: string): Promise<void> {
  await apiClient.patch(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {})
}

export async function loadJourney(
  role: AppRole,
  kycStatus: UserProfile['kycStatus'],
  selectedContractId?: string | null
): Promise<JourneyData> {
  const bookingsPath =
    role === 'tenant'
      ? '/bookings/my?limit=100'
      : '/bookings/landlord?limit=100'
  const [bookingRes, allContracts] = await Promise.all([
    apiClient.get<{ items?: ApiBookingItem[] }>(bookingsPath),
    getMobileContracts(),
  ])
  const contracts = allContracts ?? []
  const paymentLists = await Promise.all(
    contracts.map(c => getMobilePayments(c._id).catch(() => []))
  )
  return buildJourney(role, {
    kycStatus,
    bookings: (bookingRes?.items ?? []).map(mapBooking),
    contracts,
    payments: paymentLists.flat(),
    selectedContractId,
  })
}
