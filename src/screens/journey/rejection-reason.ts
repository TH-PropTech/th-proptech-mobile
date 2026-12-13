const REJECTION_REASON_LABELS: Record<string, string> = {
  PROPERTY_UNAVAILABLE: 'Căn hộ không còn khả dụng',
  SELF_LEASE_DATA_CLEANUP: 'Dữ liệu thử nghiệm tự thuê đã được dọn',
  OTHER: 'Lý do khác',
}

const DEFAULT_REJECTION_LABEL = 'Chủ nhà đã từ chối yêu cầu'

export function formatApplicationRejectionReason(
  reasonCode: string | null | undefined
): string {
  const trimmed = reasonCode?.trim()
  if (!trimmed) return DEFAULT_REJECTION_LABEL
  if (/^[A-Z0-9_]+$/.test(trimmed)) {
    return REJECTION_REASON_LABELS[trimmed] ?? DEFAULT_REJECTION_LABEL
  }
  return trimmed
}
