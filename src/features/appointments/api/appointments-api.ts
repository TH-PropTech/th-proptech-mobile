import { apiClient } from '@/shared/api/api-client'
import type { AppRole } from '@/domain/role'

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'cancelled'
  | 'completed'

export type AppointmentFilterStatus = 'all' | AppointmentStatus

export interface AppointmentStatusCounts {
  pending: number
  confirmed: number
  rejected: number
  cancelled: number
  completed: number
}

export interface MobileAppointment {
  id: string
  apartmentId: string
  apartmentTitle: string
  visitAt: string
  method: 'onsite' | 'video'
  status: AppointmentStatus
  tenantName: string | null
  tenantPhone: string | null
  landlordName: string | null
  landlordPhone: string | null
  note: string | null
  rejectedReason: string | null
}

export interface MobileAppointmentListResult {
  items: MobileAppointment[]
  statusCounts: AppointmentStatusCounts
}

interface ApiBookingRecord {
  _id?: string
  id?: string
  apartmentId?: string
  apartmentTitle?: string
  visitAt?: string
  method?: 'onsite' | 'video'
  status?: AppointmentStatus
  tenantName?: string | null
  tenantPhone?: string | null
  landlordName?: string | null
  landlordPhone?: string | null
  note?: string | null
  rejectedReason?: string | null
}

interface ApiBookingListResponse {
  items?: ApiBookingRecord[]
  statusCounts?: AppointmentStatusCounts
}

const EMPTY_COUNTS: AppointmentStatusCounts = {
  pending: 0,
  confirmed: 0,
  rejected: 0,
  cancelled: 0,
  completed: 0,
}

export async function fetchAppointments(
  role: AppRole,
  status: AppointmentFilterStatus = 'all'
): Promise<MobileAppointmentListResult> {
  const base = role === 'landlord' ? '/bookings/landlord' : '/bookings/my'
  const query =
    status === 'all'
      ? 'limit=100'
      : `limit=100&status=${encodeURIComponent(status)}`
  const res = await apiClient.get<ApiBookingListResponse>(`${base}?${query}`)
  const rawItems = res?.items ?? []

  const items: MobileAppointment[] = rawItems.map(b => ({
    id: b._id || b.id || '',
    apartmentId: b.apartmentId || '',
    apartmentTitle: b.apartmentTitle || 'Căn hộ',
    visitAt: b.visitAt || '',
    method: b.method === 'video' ? 'video' : 'onsite',
    status: b.status || 'pending',
    tenantName: b.tenantName ?? null,
    tenantPhone: b.tenantPhone ?? null,
    landlordName: b.landlordName ?? null,
    landlordPhone: b.landlordPhone ?? null,
    note: b.note ?? null,
    rejectedReason: b.rejectedReason ?? null,
  }))

  if (res?.statusCounts) {
    return { items, statusCounts: res.statusCounts }
  }

  const computed: AppointmentStatusCounts = { ...EMPTY_COUNTS }
  for (const item of items) {
    computed[item.status] += 1
  }
  return { items, statusCounts: computed }
}

export async function approveBooking(bookingId: string): Promise<void> {
  await apiClient.patch(`/bookings/${encodeURIComponent(bookingId)}/status`, {
    status: 'confirmed',
  })
}

export async function rejectBooking(
  bookingId: string,
  rejectedReason: string
): Promise<void> {
  await apiClient.patch(`/bookings/${encodeURIComponent(bookingId)}/status`, {
    status: 'rejected',
    rejectedReason,
  })
}

export async function completeBooking(bookingId: string): Promise<void> {
  await apiClient.patch(`/bookings/${encodeURIComponent(bookingId)}/status`, {
    status: 'completed',
  })
}

export async function cancelBooking(bookingId: string): Promise<void> {
  await apiClient.patch(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {})
}
