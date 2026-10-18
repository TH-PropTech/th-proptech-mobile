import type { MobileDepositEscrow } from '../api/payments-api'

export function isDepositConflict(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    error.status === 409
  )
}

/** Backend rejects non-Ví Mộc gateways for deposits when escrow is enabled. */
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

export type DepositEscrowStage =
  | 'held'
  | 'releasing'
  | 'released'
  | 'refunding'
  | 'refunded'

const ESCROW_STAGE_LABEL: Record<DepositEscrowStage, string> = {
  held: 'Đang ký quỹ',
  releasing: 'Đang chuyển cho chủ nhà',
  released: 'Đã chuyển cho chủ nhà',
  refunding: 'Đang hoàn cho khách thuê',
  refunded: 'Đã hoàn cho khách thuê',
}

/**
 * Where the escrowed deposit is right now, or null for legacy (direct-paid)
 * agreements and for escrow that has not been funded yet.
 */
export function getDepositEscrowStage(
  status: string,
  escrow: MobileDepositEscrow | null | undefined
): DepositEscrowStage | null {
  if (status === 'released') return 'released'
  if (status === 'refunded') return 'refunded'
  if (!escrow) return null
  if (escrow.status === 'AUTO_REFUNDED') return 'refunded'
  const settlement = escrow.settlement
  if (settlement) {
    const done = settlement.state === 'settled'
    if (settlement.kind === 'release') return done ? 'released' : 'releasing'
    return done ? 'refunded' : 'refunding'
  }
  return escrow.status === 'HELD' ? 'held' : null
}

export function getDepositEscrowLabel(
  status: string,
  escrow: MobileDepositEscrow | null | undefined
): string | null {
  const stage = getDepositEscrowStage(status, escrow)
  return stage ? ESCROW_STAGE_LABEL[stage] : null
}
