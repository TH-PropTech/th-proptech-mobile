export interface LedgerEvidenceEntry {
  id: string
  event: string
  status: string
  txHash?: string | null
  blockNumber?: number | null
}

const EVENT_LABELS: Record<string, string> = {
  governance_snapshot_published: 'Điều khoản áp dụng',
  governance_published: 'Điều khoản áp dụng',
  move_in_settled: 'Quyết toán nhận nhà',
  handover_recorded: 'Bàn giao nhận nhà',
  handover_completed: 'Bàn giao nhận nhà',
  contract_ledger: 'Ghi nhận hợp đồng',
}

const STATUS_LABELS: Record<string, string> = {
  'not-requested': 'Chưa yêu cầu ghi nhận',
  pending: 'Đang chờ xác nhận',
  processing: 'Đang ghi nhận',
  'confirmed-simulation': 'Đã xác nhận (thử nghiệm)',
  'confirmed-fabric': 'Đã xác nhận trên sổ cái',
  'failed-retryable': 'Ghi nhận lỗi, đang thử lại',
  'failed-terminal': 'Ghi nhận thất bại',
  'integrity-mismatch': 'Nội dung không khớp bản đã khóa',
  confirmed: 'Đã xác nhận',
  failed: 'Ghi nhận thất bại',
}

export function ledgerStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status
}

function normalizedEventKey(event: string): string {
  return event
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

export function ledgerEventLabel(event: string): string {
  const normalized = normalizedEventKey(event)
  return EVENT_LABELS[normalized] ?? normalized.replace(/_/g, ' ')
}

export function ledgerNetworkLabel(
  networkMode: 'simulation' | 'fabric'
): string {
  return networkMode === 'fabric'
    ? 'Lưu vết chống sửa đổi'
    : 'Chế độ thử nghiệm'
}

export function shouldShowBlockNumber(
  networkMode: 'simulation' | 'fabric',
  blockNumber: number | null | undefined
): boolean {
  return networkMode === 'fabric' && blockNumber != null
}
