import type { MobilePayment } from '../api/payments-api'

const formatVnd = (amount: number): string => amount.toLocaleString('vi-VN')

const TYPE_LABELS: Record<string, string> = {
  rent: 'Tiền thuê',
  penalty: 'Lãi chậm trả',
  deposit: 'Tiền cọc',
  'deposit-topup': 'Bổ sung cọc',
  'platform-fee': 'Phí nền tảng',
}

export function paymentTypeLabel(type: string | undefined): string {
  return TYPE_LABELS[type ?? 'rent'] ?? 'Khoản thanh toán'
}

const STATUS_LABELS: Record<string, string> = {
  unpaid: 'Chưa thanh toán',
  paid: 'Đã thanh toán',
  overdue: 'Quá hạn',
  waived: 'Đã miễn',
}

/** Nhãn trạng thái hóa đơn; không bao giờ trả mã thô của backend. */
export function paymentStatusLabel(status: string | undefined): string {
  return STATUS_LABELS[status ?? ''] ?? 'Không xác định'
}

/** Hóa đơn lãi chậm trả đi cùng endpoint thanh toán tiền thuê; chỉ phí nền tảng dùng endpoint hóa đơn. */
export function usesRentEndpoint(
  payment: Pick<MobilePayment, 'type'>
): boolean {
  return payment.type !== 'platform-fee'
}

/** Khách thuê chỉ trả được khoản chưa thanh toán hoặc quá hạn; khoản đã trả hoặc đã miễn thì không. */
export function canPayPayment(payment: Pick<MobilePayment, 'status'>): boolean {
  return payment.status === 'unpaid' || payment.status === 'overdue'
}

/** Lãi tạm tính của hóa đơn tiền thuê quá hạn; số tiền được chốt khi thanh toán. */
export function accruedInterestNote(
  payment: Pick<
    MobilePayment,
    'type' | 'status' | 'daysLate' | 'accruedLateInterest'
  >
): string | null {
  if ((payment.type ?? 'rent') !== 'rent' || payment.status !== 'overdue') {
    return null
  }
  if (!payment.daysLate) return null
  const interest = payment.accruedLateInterest
    ? ` · Lãi tạm tính ${formatVnd(payment.accruedLateInterest)} đ`
    : ''
  return `Trễ ${payment.daysLate} ngày${interest}. Số tiền được chốt khi thanh toán.`
}

/** Cách tính hóa đơn lãi chậm trả; hai bên tự thanh toán, nền tảng không thu hộ. */
export function penaltyBreakdown(
  payment: Pick<MobilePayment, 'type' | 'latePenalty'>
): string | null {
  const detail = payment.latePenalty
  if (payment.type !== 'penalty' || !detail) return null
  return (
    `Gốc ${formatVnd(detail.baseAmount)} đ × ${detail.ratePerYear}%/năm × ` +
    `${detail.daysLate} ngày trễ / 365. Trả trực tiếp cho chủ nhà; nền tảng không thu hộ.`
  )
}

export function waivedNote(
  payment: Pick<MobilePayment, 'status' | 'waiveReason'>
): string | null {
  if (payment.status !== 'waived') return null
  return payment.waiveReason
    ? `Chủ nhà đã miễn: ${payment.waiveReason}`
    : 'Chủ nhà đã miễn khoản này.'
}
