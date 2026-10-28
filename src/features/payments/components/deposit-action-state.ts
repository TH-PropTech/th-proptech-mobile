export function isDepositConflict(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    error.status === 409
  )
}

/** Backend rejects non-Ví Mộc gateways for deposits. */
export function isDepositProviderUnsupported(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false
  const { status, body } = error as {
    status?: unknown
    body?: { code?: unknown } | null
  }
  return status === 422 && body?.code === 'DEPOSIT_PROVIDER_NOT_SUPPORTED'
}

export const DEPOSIT_PROVIDER_UNSUPPORTED_MESSAGE =
  'Tiền cọc chỉ thanh toán được qua Ví Mộc. Vui lòng chọn lại cổng thanh toán.'

const DEPOSIT_STATUS_LABEL: Record<string, string> = {
  draft: 'Chờ đồng ý thỏa thuận',
  accepted: 'Chờ thanh toán',
  'payment-pending': 'Đang chờ thanh toán',
  paid: 'Đã thanh toán cọc',
  'applied-to-lease-security': 'Đã áp dụng làm tiền cọc hợp đồng',
  released: 'Đã chuyển cho chủ nhà',
  refunded: 'Đã hoàn cho khách thuê',
  cancelled: 'Đã hủy',
  expired: 'Đã hết hạn',
}

const FALLBACK_STATUS_LABEL = 'Đang cập nhật'

/** Plain-language deposit status; unknown codes never reach the screen raw. */
export function getDepositStatusLabel(status: string): string {
  return DEPOSIT_STATUS_LABEL[status] ?? FALLBACK_STATUS_LABEL
}
