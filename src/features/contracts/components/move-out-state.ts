import type {
  DepositStatement,
  DepositStatementLine,
  LineResponseInput,
  MoveOutHandover,
} from '../api/move-out-api'

export type MoveOutStage =
  | 'not-started'
  | 'confirm-handover'
  | 'handover-expired'
  | 'handover-disputed'
  | 'awaiting-statement'
  | 'respond-deductions'
  | 'respond-expired'
  | 'statement-disputed'
  | 'awaiting-refund'
  | 'confirm-refund'
  | 'closed'

export interface MoveOutStageView {
  label: string
  description: string
  journeyStatus: 'completed' | 'current' | 'upcoming'
  /** Tenant may open a dispute (the server enforces this too). */
  canDispute: boolean
}

const isPast = (iso: string | null | undefined, now: Date): boolean =>
  Boolean(iso) && new Date(iso as string).getTime() < now.getTime()

export function deriveMoveOutStage(
  handover: MoveOutHandover | null,
  statement: DepositStatement | null,
  now: Date = new Date()
): MoveOutStage {
  if (statement && statement.status !== 'draft') {
    switch (statement.status) {
      case 'awaiting-tenant':
        return isPast(statement.responseDueAt, now)
          ? 'respond-expired'
          : 'respond-deductions'
      case 'accepted':
        return 'awaiting-refund'
      case 'disputed':
        return 'statement-disputed'
      case 'refund-recorded':
        return statement.refunds.some(r => !r.tenantAcknowledgedAt)
          ? 'confirm-refund'
          : 'awaiting-refund'
      case 'closed':
        return 'closed'
    }
  }
  if (!handover) return 'not-started'
  if (handover.status === 'disputed') return 'handover-disputed'
  if (handover.status === 'completed') return 'awaiting-statement'
  return isPast(handover.responseDueAt, now)
    ? 'handover-expired'
    : 'confirm-handover'
}

const STAGE_VIEW: Record<MoveOutStage, MoveOutStageView> = {
  'not-started': {
    label: 'Chưa có biên bản trả nhà',
    description: 'Chủ nhà chưa lập biên bản trả nhà cho hợp đồng này.',
    journeyStatus: 'upcoming',
    canDispute: false,
  },
  'confirm-handover': {
    label: 'Xác nhận biên bản trả nhà',
    description:
      'Kiểm tra số điện, số nước, chìa khóa và đồ đạc rồi xác nhận hoặc phản đối trong hạn.',
    journeyStatus: 'current',
    canDispute: true,
  },
  'handover-expired': {
    label: 'Đã hết hạn phản hồi biên bản',
    description:
      'Hạn phản hồi đã qua. Bạn vẫn có thể yêu cầu tranh chấp nếu không đồng ý.',
    journeyStatus: 'current',
    canDispute: true,
  },
  'handover-disputed': {
    label: 'Biên bản trả nhà đang tranh chấp',
    description:
      'Biên bản đang được xem xét theo quy trình giải quyết tranh chấp.',
    journeyStatus: 'current',
    canDispute: false,
  },
  'awaiting-statement': {
    label: 'Chờ bảng khấu trừ cọc',
    description: 'Biên bản đã chốt. Chủ nhà sẽ lập bảng khấu trừ tiền cọc.',
    journeyStatus: 'current',
    canDispute: false,
  },
  'respond-deductions': {
    label: 'Phản hồi các khoản khấu trừ',
    description:
      'Chấp nhận hoặc phản đối từng khoản khấu trừ trong hạn. Khoản phản đối cần ghi lý do.',
    journeyStatus: 'current',
    canDispute: true,
  },
  'respond-expired': {
    label: 'Đã hết hạn phản hồi khấu trừ',
    description:
      'Hạn phản hồi đã qua. Bạn vẫn có thể yêu cầu tranh chấp nếu không đồng ý.',
    journeyStatus: 'current',
    canDispute: true,
  },
  'statement-disputed': {
    label: 'Bảng khấu trừ đang tranh chấp',
    description: 'Bảng khấu trừ có khoản bị phản đối và đang được xem xét.',
    journeyStatus: 'current',
    canDispute: false,
  },
  'awaiting-refund': {
    label: 'Chờ chủ nhà hoàn cọc',
    description:
      'Bảng khấu trừ đã chốt. Chủ nhà hoàn phần cọc còn lại cho bạn.',
    journeyStatus: 'current',
    canDispute: true,
  },
  'confirm-refund': {
    label: 'Xác nhận đã nhận hoàn cọc',
    description:
      'Chủ nhà đã hoàn cọc. Hãy kiểm tra Ví Mộc và xác nhận khi đã nhận đủ.',
    journeyStatus: 'current',
    canDispute: false,
  },
  closed: {
    label: 'Đã hoàn cọc',
    description: 'Việc trả nhà và hoàn cọc đã hoàn tất.',
    journeyStatus: 'completed',
    canDispute: false,
  },
}

export const getMoveOutStageView = (stage: MoveOutStage): MoveOutStageView =>
  STAGE_VIEW[stage]

export function isStatementDisputable(
  statement: DepositStatement | null | undefined
): boolean {
  if (!statement) return false
  return (
    (statement.status === 'awaiting-tenant' ||
      statement.status === 'accepted') &&
    !statement.dispute
  )
}

const HANDOVER_STATUS_LABEL: Record<MoveOutHandover['status'], string> = {
  recorded: 'Chờ khách thuê xác nhận',
  completed: 'Đã chốt',
  disputed: 'Đang tranh chấp',
}

const STATEMENT_STATUS_LABEL: Record<DepositStatement['status'], string> = {
  draft: 'Đang soạn',
  'awaiting-tenant': 'Chờ khách thuê phản hồi',
  accepted: 'Đã chốt',
  disputed: 'Đang tranh chấp',
  'refund-recorded': 'Đã ghi nhận hoàn cọc',
  closed: 'Đã hoàn tất',
}

const FALLBACK_LABEL = 'Đang cập nhật'

export const getHandoverStatusLabel = (status: string): string =>
  HANDOVER_STATUS_LABEL[status as MoveOutHandover['status']] ?? FALLBACK_LABEL

export const getStatementStatusLabel = (status: string): string =>
  STATEMENT_STATUS_LABEL[status as DepositStatement['status']] ?? FALLBACK_LABEL

const CONDITION_LABEL: Record<string, string> = {
  good: 'Tốt',
  damaged: 'Hư hỏng',
  missing: 'Thiếu',
}

export const getConditionLabel = (
  condition: string | null | undefined
): string =>
  (condition ? CONDITION_LABEL[condition] : undefined) ?? 'Chưa ghi nhận'

export const REJECT_NOTE_REQUIRED_MESSAGE =
  'Vui lòng ghi lý do cho khoản bạn phản đối.'
export const MISSING_DECISION_MESSAGE =
  'Vui lòng chọn chấp nhận hoặc phản đối cho từng khoản.'

export type ResponseDraft = Record<
  string,
  { decision?: 'accept' | 'reject'; note?: string }
>

export type BuildResponsesResult =
  | { ok: true; responses: LineResponseInput[] }
  | { ok: false; error: string }

export function buildLineResponses(
  lines: DepositStatementLine[],
  draft: ResponseDraft
): BuildResponsesResult {
  const responses: LineResponseInput[] = []
  for (const line of lines) {
    const entry = draft[line.id]
    if (!entry?.decision) return { ok: false, error: MISSING_DECISION_MESSAGE }
    const note = entry.note?.trim()
    if (entry.decision === 'reject') {
      if (!note) return { ok: false, error: REJECT_NOTE_REQUIRED_MESSAGE }
      responses.push({ lineId: line.id, decision: 'reject', note })
    } else {
      responses.push({ lineId: line.id, decision: 'accept' })
    }
  }
  return { ok: true, responses }
}

export function summarizeStatement(statement: DepositStatement): {
  totalDeduction: number
  payable: number
  refunded: number
} {
  const totalDeduction = statement.lines.reduce((sum, l) => sum + l.amount, 0)
  return {
    totalDeduction,
    payable: Math.max(statement.depositAmount - totalDeduction, 0),
    refunded: statement.refunds.reduce((sum, r) => sum + r.amount, 0),
  }
}

/**
 * Trạng thái trả nhà sau chấm dứt khi chưa có biên bản trả nhà:
 * - `return-overdue`: đã qua ngày hiệu lực chấm dứt mà khách chưa báo đã trả nhà.
 * - `awaiting-record`: khách đã báo, chủ nhà còn trong hạn ghi biên bản.
 * - `record-overdue`: khách đã báo, chủ nhà quá hạn ghi biên bản.
 */
export type ReturnNoticeState =
  | 'return-overdue'
  | 'awaiting-record'
  | 'record-overdue'

export interface ReturnNoticeInput {
  contractStatus?: string | null | undefined
  terminationRequestId?: string | null | undefined
  terminationEffectiveAt?: string | null | undefined
  returnNotice?: { recordDueAt: string } | null | undefined
  hasHandover: boolean
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000
/** Số ngày lịch theo giờ Việt Nam, để so ngày hiệu lực với hôm nay. */
const vnDay = (time: number): number =>
  Math.floor((time + VN_OFFSET_MS) / DAY_MS)

export function getReturnNoticeState(
  input: ReturnNoticeInput,
  now: Date = new Date()
): ReturnNoticeState | null {
  if (input.hasHandover) return null
  if (input.returnNotice) {
    return now.getTime() > Date.parse(input.returnNotice.recordDueAt)
      ? 'record-overdue'
      : 'awaiting-record'
  }
  if (
    input.contractStatus === 'terminated' &&
    input.terminationRequestId &&
    input.terminationEffectiveAt &&
    vnDay(Date.parse(input.terminationEffectiveAt)) < vnDay(now.getTime())
  )
    return 'return-overdue'
  return null
}

/** Khách được báo đã trả nhà khi hợp đồng đã chấm dứt hoặc đang có thông báo chấm dứt. */
export function canReportReturned(input: ReturnNoticeInput): boolean {
  return (
    !input.hasHandover &&
    !input.returnNotice &&
    (input.contractStatus === 'terminated' ||
      (input.contractStatus === 'active' &&
        Boolean(input.terminationRequestId)))
  )
}

const formatVnDate = (iso: string | null | undefined): string =>
  iso
    ? new Date(iso).toLocaleDateString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
      })
    : ''

/** Nội dung banner trả nhà sau chấm dứt, theo vai trò người xem. */
export function getReturnNoticeBanner(
  state: ReturnNoticeState,
  role: 'tenant' | 'landlord',
  dates: {
    effectiveAt?: string | null | undefined
    recordDueAt?: string | null | undefined
  }
): { title: string; message: string } {
  const due = formatVnDate(dates.recordDueAt)
  if (state === 'awaiting-record') {
    return role === 'tenant'
      ? {
          title: 'Đã báo trả nhà',
          message: `Chủ nhà cần ghi biên bản trả nhà trước ${due}. Căn hộ được mở cho thuê lại khi có biên bản.`,
        }
      : {
          title: 'Khách thuê báo đã trả nhà',
          message: `Vui lòng ghi biên bản trả nhà trước ${due}.`,
        }
  }
  if (state === 'record-overdue') {
    return role === 'tenant'
      ? {
          title: 'Chủ nhà quá hạn ghi biên bản trả nhà',
          message: `Hạn ghi biên bản là ${due}. Hệ thống đã lưu lại sự việc làm chứng cứ.`,
        }
      : {
          title: 'Quá hạn ghi biên bản trả nhà',
          message: `Hạn ghi biên bản là ${due}. Vui lòng ghi biên bản trả nhà ngay.`,
        }
  }
  return {
    title: 'Quá hạn trả nhà',
    message: `Hợp đồng đã chấm dứt từ ngày ${formatVnDate(dates.effectiveAt)}. Khách thuê phải trả tiền thuê cho thời gian chậm trả nhà; khoản này được khấu trừ qua bảng khấu trừ cọc.`,
  }
}
