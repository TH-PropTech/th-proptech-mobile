import type { Booking } from '@/domain/types'

const LABELS: Record<Booking['status'], string> = {
  pending: 'Chờ duyệt',
  confirmed: 'Đã xác nhận',
  rejected: 'Bị từ chối',
  cancelled: 'Đã hủy',
  completed: 'Đã xem',
}

/** Nhãn trạng thái lịch hẹn; trạng thái lạ hiện nguyên văn thay vì đoán "Chờ duyệt". */
export function bookingStatusLabel(status: string | undefined): string {
  return LABELS[(status ?? 'pending') as Booking['status']] ?? status ?? ''
}

/** Khách chỉ hủy được lịch còn chờ hoặc đã xác nhận (cùng điều kiện với Backend). */
export function isBookingCancellable(status: string | undefined): boolean {
  return status === 'pending' || status === 'confirmed'
}
