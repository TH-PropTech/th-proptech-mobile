import { apiClient } from '@/shared/api/api-client'
import { getJourneyProgress, getNextJourneyStep } from '@/domain/journey'
import type { AppRole } from '@/domain/role'
import type {
  BlockchainRecord,
  Booking,
  Contract,
  JourneyStep,
  Payment,
  UserProfile,
} from '@/domain/types'
import {
  getMobileContracts,
  type MobileContract,
  type MobileContractStatus,
} from '@/features/contracts/api/contracts-api'
import {
  getMobilePayments,
  type MobilePayment,
} from '@/features/payments/api/payments-api'
import { bookingStatusLabel } from '@/features/journey/booking-status'
import { buildJourney, mapBooking } from './journey-api'

export interface JourneyItem {
  id: string
  kind: 'contract' | 'booking'
  contractId: string | null
  bookingId: string | null
  propertyTitle: string
  code: string | null
  statusLabel: string
  isClosed: boolean
  progress: number
  nextStep: JourneyStep | undefined
  steps: JourneyStep[]
  bookings: Booking[]
  contracts: Contract[]
  payments: Payment[]
  records: BlockchainRecord[]
}

const CONTRACT_STATUS_LABELS: Record<MobileContractStatus, string> = {
  draft: 'Bản nháp',
  'deposit-pending': 'Chờ đặt cọc',
  'deposit-paid': 'Đã đặt cọc',
  'awaiting-signature': 'Chờ ký hợp đồng',
  'fully-signed-pending-deposit': 'Đã ký, chờ cọc',
  active: 'Đang hiệu lực',
  terminated: 'Đã chấm dứt',
  cancelled: 'Đã hủy',
  completed: 'Đã hoàn tất',
}

export function buildJourneyItems(
  role: AppRole,
  input: {
    kycStatus: UserProfile['kycStatus']
    bookings: Booking[]
    contracts: MobileContract[]
    payments: MobilePayment[]
  }
): JourneyItem[] {
  const matchedBookingIds = new Set<string>()
  const items: JourneyItem[] = []

  for (const contract of input.contracts) {
    const matchedBookings = input.bookings.filter(b => {
      if (!contract.propertyTitle || !b.propertyTitle) return false
      const matched =
        b.propertyTitle.trim().toLowerCase() ===
        contract.propertyTitle.trim().toLowerCase()
      if (matched) matchedBookingIds.add(b.id)
      return matched
    })

    const matchedPayments = input.payments.filter(
      p => p.contractId === contract._id
    )
    const data = buildJourney(role, {
      kycStatus: input.kycStatus,
      bookings: matchedBookings,
      contracts: [contract],
      payments: matchedPayments,
    })

    items.push({
      id: `contract-${contract._id}`,
      kind: 'contract',
      contractId: contract._id,
      bookingId: matchedBookings[0]?.id ?? null,
      propertyTitle: contract.propertyTitle || 'Chưa cập nhật',
      code: contract.contractCode || contract._id,
      statusLabel: CONTRACT_STATUS_LABELS[contract.status] ?? 'Đang xử lý',
      isClosed:
        contract.status === 'cancelled' ||
        contract.status === 'completed' ||
        contract.status === 'terminated',
      progress: getJourneyProgress(data.steps),
      nextStep: getNextJourneyStep(data.steps),
      steps: data.steps,
      bookings: data.bookings,
      contracts: data.contracts,
      payments: data.payments,
      records: data.blockchainRecords,
    })
  }

  for (const booking of input.bookings) {
    if (matchedBookingIds.has(booking.id)) continue
    const data = buildJourney(role, {
      kycStatus: input.kycStatus,
      bookings: [booking],
      contracts: [],
      payments: [],
    })

    items.push({
      id: `booking-${booking.id}`,
      kind: 'booking',
      contractId: null,
      bookingId: booking.id,
      propertyTitle: booking.propertyTitle || 'Chưa cập nhật',
      code: null,
      statusLabel: bookingStatusLabel(booking.status),
      isClosed: booking.status === 'cancelled',
      progress: getJourneyProgress(data.steps),
      nextStep: getNextJourneyStep(data.steps),
      steps: data.steps,
      bookings: data.bookings,
      contracts: [],
      payments: [],
      records: [],
    })
  }

  return items
}

export async function loadJourneyItems(
  role: AppRole,
  kycStatus: UserProfile['kycStatus']
): Promise<JourneyItem[]> {
  const bookingsPath =
    role === 'tenant'
      ? '/bookings/my?limit=100'
      : '/bookings/landlord?limit=100'
  const [bookingRes, allContracts] = await Promise.all([
    apiClient.get<{ items?: Parameters<typeof mapBooking>[0][] }>(bookingsPath),
    getMobileContracts(),
  ])
  const contracts = allContracts ?? []
  const paymentLists = await Promise.all(
    contracts.map(c => getMobilePayments(c._id).catch(() => []))
  )
  return buildJourneyItems(role, {
    kycStatus,
    bookings: (bookingRes?.items ?? []).map(mapBooking),
    contracts,
    payments: paymentLists.flat(),
  })
}
