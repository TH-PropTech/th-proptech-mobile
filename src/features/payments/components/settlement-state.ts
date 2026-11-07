export type SettlementCardRole = 'tenant' | 'landlord'

export interface SettlementCardModel {
  id: string
  status: string
  total: number
  dueAt: string
  lines: { kind: string; amount: number; paymentId?: string | null }[]
}

export function canTenantPaySettlement(
  role: SettlementCardRole,
  status: string
): boolean {
  return role === 'tenant' && status !== 'paid' && status !== 'cancelled'
}

export function settlementStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: 'Chờ thanh toán',
    'partially-paid': 'Thanh toán một phần',
    paid: 'Đã thanh toán',
    overdue: 'Quá hạn',
    cancelled: 'Đã hủy',
  }
  return labels[status] ?? 'Đang cập nhật'
}

// Giữ đồng bộ với frontend/src/features/move-in-settlement/lib/move-in-labels.ts.
const LINE_KIND_LABELS: Record<string, string> = {
  FIRST_RENT: 'Tiền thuê kỳ đầu',
  DEPOSIT_TOPUP: 'Tiền cọc bổ sung',
  TENANT_SERVICE_FEE: 'Phí dịch vụ',
}

/** Mã lạ không bao giờ hiện thô. */
export function settlementLineLabel(kind: string): string {
  return LINE_KIND_LABELS[kind] ?? 'Khoản khác'
}
