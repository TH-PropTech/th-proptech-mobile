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
  getMobilePaymentsBatch,
  type MobilePayment,
} from '@/features/payments/api/payments-api'
import { bookingStatusLabel } from '@/features/journey/booking-status'
import {
  getRentalApplicationsMobile,
  resolveApartmentTitles,
  type MobileRentalApplication,
} from '@/features/rental-application/api/rental-application-api'
import { resolveContractHandoffId } from '@/features/rental-application/components/rental-application-handoff'
import { describeRentalApplication } from '@/features/rental-application/components/rental-application-view'
import { buildJourney, mapBooking } from './journey-api'
import {
  CONTRACT_STATUS_META,
  getContractActionLabel,
  getContractStatusMeta,
  type ContractStatusMeta,
  type JourneyContractStatusTone,
} from '../contract-status-meta'

export {
  CONTRACT_STATUS_META,
  getContractActionLabel,
  getContractStatusMeta,
  type ContractStatusMeta,
  type JourneyContractStatusTone,
}

export interface JourneyItem {
  id: string
  kind: 'contract' | 'booking' | 'application'
  contractId: string | null
  bookingId: string | null
  propertyTitle: string
  code: string | null
  statusLabel: string
  statusTone?: JourneyContractStatusTone
  contractStatus?: MobileContractStatus | null
  signedByTenant?: boolean | null
  isPending?: boolean
  isClosed: boolean
  progress: number
  nextStep: JourneyStep | undefined
  steps: JourneyStep[]
  bookings: Booking[]
  contracts: Contract[]
  payments: Payment[]
  records: BlockchainRecord[]
  application?: MobileRentalApplication
  applicationSummary?: string
}

export function buildJourneyItems(
  role: AppRole,
  input: {
    currentUserId?: string | null
    kycStatus: UserProfile['kycStatus']
    bookings: Booking[]
    contracts: MobileContract[]
    payments: MobilePayment[]
    applications?: MobileRentalApplication[]
    applicationTitles?: Record<string, string | null>
  }
): JourneyItem[] {
  const me = input.currentUserId?.trim() || null
  const roleContracts = me
    ? input.contracts.filter(c =>
        role === 'tenant' ? c.tenantId === me : c.landlordId === me
      )
    : input.contracts
  const roleApplications = me
    ? (input.applications ?? []).filter(app =>
        role === 'tenant'
          ? !app.tenantId || app.tenantId === me
          : !app.landlordId || app.landlordId === me
      )
    : (input.applications ?? [])

  const matchedBookingIds = new Set<string>()
  const contractIds = new Set(roleContracts.map(c => c._id))
  const items: JourneyItem[] = []

  for (const app of roleApplications) {
    const handoffContractId = resolveContractHandoffId(
      app.contractHandoff?.contractId ?? app.contractId
    )
    if (
      app.status === 'accepted' &&
      handoffContractId &&
      contractIds.has(handoffContractId)
    ) {
      continue
    }
    const card = describeRentalApplication(app, input.applicationTitles ?? {})
    const isPending =
      app.status === 'pending' ||
      (app.status === 'accepted' && !handoffContractId)
    const handoffStatus =
      (app.contractHandoff?.contractStatus as
        | MobileContractStatus
        | undefined) ?? null
    const handoffMeta = getContractStatusMeta(handoffStatus)
    const statusTone: JourneyContractStatusTone = handoffMeta
      ? handoffMeta.tone
      : app.status === 'rejected'
        ? 'neutral-muted'
        : isPending
          ? 'warning'
          : 'success'
    items.push({
      id: `app-${app._id}`,
      kind: 'application',
      contractId: handoffContractId,
      contractStatus: handoffStatus,
      signedByTenant: app.contractHandoff?.signedByTenant ?? null,
      bookingId: null,
      propertyTitle: card.name,
      code: null,
      statusLabel: app.status === 'pending' ? 'Chờ duyệt' : card.statusLabel,
      statusTone,
      isPending,
      isClosed: app.status === 'rejected',
      progress:
        app.status === 'pending' ? 15 : app.status === 'accepted' ? 30 : 100,
      nextStep: isPending
        ? {
            id: 'application',
            label: role === 'landlord' ? 'Duyệt đơn thuê' : 'Chờ chủ nhà duyệt',
            description: card.summary,
            status: 'current',
          }
        : undefined,
      steps: [],
      bookings: [],
      contracts: [],
      payments: [],
      records: [],
      application: app,
      applicationSummary: card.summary,
    })
  }

  for (const contract of roleContracts) {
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
      statusLabel: CONTRACT_STATUS_META[contract.status]?.label ?? 'Đang xử lý',
      statusTone: CONTRACT_STATUS_META[contract.status]?.tone ?? 'neutral',
      contractStatus: contract.status,
      signedByTenant: contract.signedByTenant,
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
      statusTone:
        booking.status === 'cancelled'
          ? 'neutral-muted'
          : booking.status === 'pending'
            ? 'warning'
            : 'success',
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

export interface JourneySnapshot {
  bookings: Booking[]
  /** Dữ liệu thô để chọn lại hợp đồng và tìm hợp đồng trả nhà mà không fetch lại. */
  contracts: MobileContract[]
  payments: MobilePayment[]
  items: JourneyItem[]
}

/** Một lượt tải cho màn Hồ sơ thuê: mỗi danh sách gọi đúng một lần. */
export async function loadJourneySnapshot(
  role: AppRole,
  kycStatus: UserProfile['kycStatus'],
  currentUserId?: string | null
): Promise<JourneySnapshot> {
  const bookingsPath =
    role === 'tenant'
      ? '/bookings/my?limit=100'
      : '/bookings/landlord?limit=100'
  const [bookingRes, allContracts, applications] = await Promise.all([
    apiClient.get<{ items?: Parameters<typeof mapBooking>[0][] }>(bookingsPath),
    getMobileContracts(),
    getRentalApplicationsMobile(role).catch(() => []),
  ])
  const contracts = allContracts ?? []
  const contractIds = contracts.map(c => c._id)
  const appIds = [
    ...new Set(
      applications.filter(a => !a.apartmentTitle).map(a => a.apartmentId)
    ),
  ]
  let applicationTitles: Record<string, string | null> = {}
  const [payments] = await Promise.all([
    contractIds.length > 0
      ? getMobilePaymentsBatch(contractIds).catch((): MobilePayment[] => [])
      : Promise.resolve([]),
    appIds.length > 0
      ? resolveApartmentTitles(appIds, next => {
          applicationTitles = next
        }).catch(() => undefined)
      : Promise.resolve(),
  ])
  const bookings = (bookingRes?.items ?? []).map(mapBooking)
  return {
    bookings,
    contracts,
    payments,
    items: buildJourneyItems(role, {
      currentUserId: currentUserId ?? null,
      kycStatus,
      bookings,
      contracts,
      payments,
      applications,
      applicationTitles,
    }),
  }
}
