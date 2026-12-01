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
  draft: 'Chờ khách thuê đồng ý thỏa thuận cọc',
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

export type DepositCardMode = 'consent' | 'pay' | 'readonly' | 'ended'

interface DepositCardFlow {
  activeStage?: string | null | undefined
  nextActions?:
    | { enabled: boolean; stage?: string | undefined }[]
    | null
    | undefined
}

export interface DepositCardInput {
  agreementStatus: string
  contractStatus?: string | null | undefined
  viewerRole?: 'tenant' | 'landlord' | null | undefined
  flow?: DepositCardFlow | null | undefined
}

export interface DepositCardView {
  mode: DepositCardMode
  note: string | null
}

const CONSENT_NOTE =
  'Đây là thỏa thuận về khoản cọc (số tiền, cách hoàn hoặc trừ cọc). Bấm đồng ý chưa phải là trả tiền. Căn cứ: Điều 328 Bộ luật Dân sự 2015.'

const ENDED_CONTRACT_STATUSES = new Set(['cancelled', 'terminated'])

/** Cùng quy tắc với web: bước đặt cọc chỉ bấm được khi server báo đến lượt người dùng. */
function isDepositTurn(flow: DepositCardFlow | null | undefined): boolean {
  if (!flow) return true // server cũ chưa có `flow`
  if (flow.activeStage === 'deposit') return true
  return (flow.nextActions ?? []).some(
    action => action.enabled && action.stage === 'deposit'
  )
}

/** Quyết định thẻ cọc hiện nút nào; chủ nhà và hợp đồng đã hủy không có nút. */
export function resolveDepositCardMode(
  input: DepositCardInput
): DepositCardView {
  const { agreementStatus, contractStatus, viewerRole, flow } = input
  if (
    agreementStatus === 'cancelled' ||
    (contractStatus && ENDED_CONTRACT_STATUSES.has(contractStatus))
  ) {
    return { mode: 'ended', note: null }
  }

  const waitingConsent = agreementStatus === 'draft'
  const waitingPayment =
    agreementStatus === 'accepted' || agreementStatus === 'payment-pending'
  if (!waitingConsent && !waitingPayment)
    return { mode: 'readonly', note: null }

  if (viewerRole !== 'tenant') {
    return {
      mode: 'readonly',
      note: waitingConsent
        ? 'Đang chờ khách thuê đồng ý thỏa thuận cọc.'
        : 'Đang chờ khách thuê thanh toán cọc.',
    }
  }
  if (!isDepositTurn(flow)) {
    return {
      mode: 'readonly',
      note: 'Chưa đến bước đặt cọc. Bạn sẽ được nhắc khi đến lượt.',
    }
  }
  return waitingConsent
    ? { mode: 'consent', note: CONSENT_NOTE }
    : { mode: 'pay', note: null }
}
