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
  return labels[status] ?? status
}
