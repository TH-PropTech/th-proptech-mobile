export interface HandoverCardModel {
  revision: number
  completedAt?: string | null
  handoverHash?: string | null
  meterPhotos?: { electricity: string[]; water: string[] } | null
  tenantConfirmation?: { at: string } | null
  landlordConfirmation?: { at: string } | null
  discrepancies?: { revision: number; note: string; at: string }[]
  completionReason?: string | null
}

type HandoverRole = 'tenant' | 'landlord'

const COMPLETION_REASON_LABELS: Record<string, string> = {
  'both-confirmed': 'Hai bên đã xác nhận biên bản.',
  'tenant-no-response':
    'Khách thuê không phản hồi sai lệch trong hạn 3 ngày theo Điều 9.1.',
}

export const getHandoverCompletionLabel = (
  reason: string | null | undefined
): string =>
  COMPLETION_REASON_LABELS[reason ?? 'both-confirmed'] ??
  'Biên bản đã hoàn tất.'

/** Khách đã báo sai lệch cho đúng bản hiện tại; chủ nhà phải sửa biên bản (bản mới). */
export function hasOpenDiscrepancy(
  handover: HandoverCardModel | null | undefined
): boolean {
  return (handover?.discrepancies ?? []).some(
    item => item.revision === handover?.revision
  )
}

export function canRecordHandover(
  role: HandoverRole,
  enabled: boolean,
  handover: HandoverCardModel | null | undefined
): boolean {
  return role === 'landlord' && enabled && !handover?.completedAt
}

/**
 * Chủ nhà tự ghi đã tính là xác nhận, nên chỉ còn nút khi nhân viên ghi hộ.
 * Khách thuê chỉ xác nhận khi chưa báo sai lệch cho bản này.
 */
export function canConfirmHandover(
  role: HandoverRole,
  handover: HandoverCardModel | null | undefined
): boolean {
  if (!handover?.handoverHash || handover.completedAt) return false
  if (role === 'landlord') return !handover.landlordConfirmation
  return !handover.tenantConfirmation && !hasOpenDiscrepancy(handover)
}

/** Chỉ khách thuê, trước khi xác nhận và khi chưa có sai lệch đang chờ chủ nhà sửa. */
export function canReportHandoverDiscrepancy(
  role: HandoverRole,
  handover: HandoverCardModel | null | undefined
): boolean {
  return role === 'tenant' && canConfirmHandover('tenant', handover)
}
