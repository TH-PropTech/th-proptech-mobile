import type { AppRole } from '@/domain/role'
import type { MobileContractStatus } from '@/features/contracts/api/contracts-api'

export type JourneyContractStatusTone =
  | 'success'
  | 'warning'
  | 'neutral'
  | 'neutral-muted'
  | 'danger'

export interface ContractStatusMeta {
  label: string
  tone: JourneyContractStatusTone
}

export const CONTRACT_STATUS_META: Record<
  MobileContractStatus,
  ContractStatusMeta
> = {
  draft: { label: 'Bản nháp', tone: 'neutral' },
  'deposit-pending': { label: 'Chờ đặt cọc', tone: 'warning' },
  'deposit-paid': { label: 'Đã đặt cọc', tone: 'success' },
  'awaiting-signature': { label: 'Chờ ký hợp đồng', tone: 'warning' },
  'fully-signed-pending-deposit': {
    label: 'Đã ký, chờ đặt cọc',
    tone: 'warning',
  },
  active: { label: 'Đang hiệu lực', tone: 'success' },
  terminated: { label: 'Đã chấm dứt', tone: 'neutral-muted' },
  cancelled: { label: 'Đã hủy', tone: 'neutral-muted' },
  completed: { label: 'Đã hoàn tất', tone: 'success' },
}

export function getContractStatusMeta(
  status: string | null | undefined
): ContractStatusMeta | null {
  if (!status) return null
  return CONTRACT_STATUS_META[status as MobileContractStatus] ?? null
}

/** Nhãn nút mở hợp đồng trên thẻ hồ sơ, khớp quy tắc web. */
export function getContractActionLabel(
  status: MobileContractStatus | string | null | undefined,
  role: AppRole,
  signedByTenant?: boolean | null
): 'Ký hợp đồng' | 'Thanh toán cọc' | 'Xem hợp đồng' {
  if (role === 'tenant') {
    if (status === 'awaiting-signature' && signedByTenant !== true) {
      return 'Ký hợp đồng'
    }
    if (
      status === 'fully-signed-pending-deposit' ||
      status === 'deposit-pending'
    ) {
      return 'Thanh toán cọc'
    }
  }
  return 'Xem hợp đồng'
}
