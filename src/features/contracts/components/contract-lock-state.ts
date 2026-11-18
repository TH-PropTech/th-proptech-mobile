import type { MobileContractView } from '../api/contracts-api'

const PRE_SIGNING_STATUSES: readonly string[] = [
  'draft',
  'deposit-pending',
  'deposit-paid',
  'awaiting-signature',
]

/** Chỉ hiện ở giai đoạn trước ký, và chỉ khi còn việc khóa hoặc còn chờ khóa. */
export function shouldShowLockCard(
  view: Pick<MobileContractView, 'actions' | 'document' | 'contract'>
): boolean {
  if (!PRE_SIGNING_STATUSES.includes(view.contract.status)) return false
  const state = getLockCardState(view)
  return state.canLock || !state.ready
}

export interface LockCardState {
  canLock: boolean
  /** Bản PDF chuẩn đã có, sẵn sàng ký. */
  ready: boolean
  description: string
  statusText: string
}

/** Lời và trạng thái của thẻ khóa nội dung; cùng chữ với bản web. */
export function getLockCardState(
  view: Pick<MobileContractView, 'actions' | 'document'>
): LockCardState {
  const canLock =
    view.actions.canLockContent === true ||
    view.actions.canLockArtifact === true
  const ready = Boolean(view.document.canonicalArtifact)
  return {
    canLock,
    ready,
    description: view.document.lockedHash
      ? 'Nội dung đã khóa và sẵn sàng cho các bước thanh toán, ký số và lưu vết hợp đồng.'
      : 'Hãy kiểm tra nội dung trước khi khóa bản PDF để cả hai bên cùng ký đúng một bản.',
    statusText: ready
      ? 'Bản PDF hợp đồng đã được khóa và sẵn sàng ký kết'
      : 'Đang chờ Chủ nhà kiểm tra và khóa nội dung hợp đồng',
  }
}
