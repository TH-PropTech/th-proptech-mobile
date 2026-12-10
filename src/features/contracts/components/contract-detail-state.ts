import type {
  MobileContract,
  MobileContractAmendmentSummary,
  MobileContractDocument,
  MobileContractFlow,
  MobileContractParty,
  MobileContractStatus,
  MobileContractView,
} from '../api/contracts-api'

/**
 * Mã thỏa thuận cọc để tải thẻ đặt cọc. Backend trả `deposit.agreementId` ở bản xem hợp đồng và
 * `depositAgreementId` ở chi tiết hợp đồng; không có trường `depositDetails`.
 */
export function resolveDepositAgreementId(
  view: Pick<MobileContractView, 'deposit'> | null,
  contract: Pick<MobileContract, 'depositAgreementId' | 'depositDetails'> | null
): string | null {
  return (
    view?.deposit?.agreementId ??
    contract?.depositAgreementId ??
    contract?.depositDetails?.id ??
    null
  )
}

export type ProgressState = 'done' | 'active' | 'upcoming' | 'blocked'

export interface ProgressStep {
  key: string
  title: string
  description: string
  state: ProgressState
}

type StageKey = 'document' | 'deposit' | 'signing' | 'ledger' | 'move-in'

const STAGE_TITLE: Record<StageKey, string> = {
  document: 'Khởi tạo dự thảo',
  deposit: 'Đặt cọc bảo đảm',
  signing: 'Ký số VNPT SmartCA',
  ledger: 'Lưu vết & kích hoạt',
  'move-in': 'Nhận nhà & bàn giao',
}

const STAGE_DESCRIPTION: Record<StageKey, Record<ProgressState, string>> = {
  document: {
    done: 'Nội dung pháp lý đã được chốt',
    active: 'Soạn thảo và chốt nội dung pháp lý',
    upcoming: 'Soạn thảo và chốt nội dung pháp lý',
    blocked: 'Cần xử lý trước khi chốt nội dung',
  },
  deposit: {
    done: 'Đã thanh toán cọc an toàn',
    active: 'Chờ thanh toán cọc',
    upcoming: 'Chưa đến bước đặt cọc',
    blocked: 'Cọc đang bị chặn, xem việc cần làm',
  },
  signing: {
    done: 'Cả hai bên đã hoàn tất ký số',
    active: 'Chờ các bên ký số',
    upcoming: 'Chờ đến lượt ký',
    blocked: 'Chưa thể ký, xem việc cần làm',
  },
  ledger: {
    done: 'Đã kích hoạt và lưu vết hợp đồng',
    active: 'Đang kích hoạt và lưu vết',
    upcoming: 'Kích hoạt sau khi hai bên ký',
    blocked: 'Lưu vết đang gặp trở ngại',
  },
  'move-in': {
    done: 'Đã thanh toán và bàn giao',
    active: 'Thanh toán khi nhận nhà và xác nhận bàn giao',
    upcoming: 'Thanh toán khi nhận nhà và hai bên xác nhận bàn giao',
    blocked: 'Thanh toán khi nhận nhà đang bị chặn',
  },
}

const FLOW_STATE: Record<string, ProgressState> = {
  done: 'done',
  active: 'active',
  blocked: 'blocked',
  upcoming: 'upcoming',
  skipped: 'upcoming',
}

const STAGE_KEYS = new Set<string>(Object.keys(STAGE_TITLE))

function isStageKey(value: string): value is StageKey {
  return STAGE_KEYS.has(value)
}

function fallbackStates(
  status: MobileContractStatus,
  signedByBoth: boolean,
  strategy?: 'DEPOSIT_FIRST' | 'SIGN_FIRST'
): Record<StageKey, ProgressState> {
  const active = status === 'active' || status === 'completed'
  const ended = status === 'terminated' || status === 'cancelled'
  // Ký trước, cọc sau: 'awaiting-signature' nghĩa là chưa cọc, không được coi là cọc đã xong.
  const depositDone =
    active ||
    status === 'deposit-paid' ||
    (status === 'awaiting-signature' && strategy !== 'SIGN_FIRST')
  return {
    document: status === 'draft' ? 'active' : 'done',
    deposit: depositDone
      ? 'done'
      : status === 'deposit-pending' ||
          status === 'fully-signed-pending-deposit'
        ? 'active'
        : 'upcoming',
    signing:
      signedByBoth || active
        ? 'done'
        : status === 'awaiting-signature'
          ? 'active'
          : 'upcoming',
    ledger: ended ? 'blocked' : active ? 'done' : 'upcoming',
    'move-in': 'upcoming',
  }
}

/** Ưu tiên `flow` do server tính; thiếu thì suy từ trạng thái hợp đồng. */
export function buildProgressSteps(input: {
  status: MobileContractStatus
  strategy?: 'DEPOSIT_FIRST' | 'SIGN_FIRST'
  signedByBoth?: boolean
  flow?: MobileContractFlow | null
}): ProgressStep[] {
  const stages = input.flow?.stages
  if (stages?.length) {
    return stages
      .filter(stage => isStageKey(stage.key))
      .map(stage => {
        const key = stage.key as StageKey
        const state = FLOW_STATE[stage.status] ?? 'upcoming'
        return {
          key,
          title: STAGE_TITLE[key],
          description: STAGE_DESCRIPTION[key][state],
          state,
        }
      })
  }
  const states = fallbackStates(
    input.status,
    input.signedByBoth ?? false,
    input.strategy
  )
  const order: StageKey[] =
    input.strategy === 'SIGN_FIRST'
      ? ['document', 'signing', 'deposit', 'ledger']
      : ['document', 'deposit', 'signing', 'ledger']
  return order.map(key => ({
    key,
    title: STAGE_TITLE[key],
    description: STAGE_DESCRIPTION[key][states[key]],
    state: states[key],
  }))
}

const ACTION_LABELS: Record<string, string> = {
  CONSENT_DEPOSIT: 'Đồng ý thỏa thuận cọc',
  PAY_DEPOSIT: 'Thanh toán cọc',
  LOCK_CONTENT: 'Khóa nội dung hợp đồng',
  LOCK_ARTIFACT: 'Khóa bản PDF hợp đồng',
  COMPLETE_KYC: 'Hoàn tất định danh eKYC',
  SIGN_SMARTCA: 'Ký số VNPT SmartCA',
  SIGN_ECONSENT: 'Ký xác nhận điện tử',
  PAY_SETTLEMENT: 'Thanh toán khi nhận nhà',
  PAY_FEE: 'Thanh toán phí dịch vụ',
  RECORD_HANDOVER: 'Ghi biên bản bàn giao',
  CONFIRM_HANDOVER: 'Xác nhận biên bản bàn giao',
  VERIFY_LEDGER: 'Đối soát bằng chứng lưu vết',
}

const REASON_LABELS: Record<string, string> = {
  DEPOSIT_NOT_READY: 'Cần đồng ý thỏa thuận cọc trước khi thanh toán.',
  DEPOSIT_AGREEMENT_METADATA_MISSING:
    'Thỏa thuận cọc thiếu thông tin phiên bản, hãy tải lại hợp đồng.',
  CONTENT_NOT_LOCKED: 'Nội dung hợp đồng chưa được khóa.',
  ARTIFACT_NOT_LOCKED: 'Bản PDF hợp đồng chưa được khóa để ký số.',
  DEPOSIT_REQUIRED: 'Cần xác nhận tiền cọc trước khi ký.',
  KYC_NOT_VERIFIED: 'Tài khoản chưa hoàn tất định danh eKYC.',
  WRONG_STATE: 'Hợp đồng chưa ở trạng thái cho phép thao tác này.',
  CONFIG_OUTDATED: 'Cấu hình hợp đồng đã đổi, cần đối soát lại.',
}

export type NextActionTone = 'action' | 'waiting' | 'done'

export interface NextActionView {
  tone: NextActionTone
  title: string
  detail: string
}

/** Đọc `flow.nextActions` (server đã lọc theo người dùng), không tự suy quyền ở client. */
export function resolveNextAction(
  flow: MobileContractFlow | null | undefined,
  contractStatus?: MobileContractStatus
): NextActionView | null {
  if (!flow) return null
  if (contractStatus === 'cancelled') {
    return {
      tone: 'done',
      title: 'Hợp đồng đã được hủy',
      detail: 'Không còn việc nào cần làm. Căn hộ đã được mở lại cho thuê.',
    }
  }
  // Đối soát lưu vết luôn bấm được, chỉ là công cụ kiểm tra, không phải việc cần làm.
  const actions = (flow.nextActions ?? []).filter(
    item => item.action !== 'VERIFY_LEDGER'
  )
  const enabled = actions.find(item => item.enabled)
  if (enabled) {
    return {
      tone: 'action',
      title: ACTION_LABELS[enabled.action] ?? enabled.action,
      detail: 'Đây là việc bạn cần làm tiếp theo cho hợp đồng này.',
    }
  }
  if (flow.activeStage === 'completed') {
    return {
      tone: 'done',
      title: 'Hợp đồng đã hoàn tất các bước',
      detail: 'Không còn việc nào cần bạn thực hiện.',
    }
  }
  const blocked = actions.find(item => !item.enabled)
  if (blocked) {
    const reason = blocked.reasonCode
      ? REASON_LABELS[blocked.reasonCode]
      : undefined
    return {
      tone: 'waiting',
      title: ACTION_LABELS[blocked.action] ?? blocked.action,
      detail:
        reason ??
        `Chưa thể thực hiện (${blocked.reasonCode ?? 'đang chờ điều kiện'}).`,
    }
  }
  return {
    tone: 'waiting',
    title: 'Đang chờ bên còn lại hoặc hệ thống',
    detail: 'Bạn chưa có việc cần làm; màn hình sẽ cập nhật khi đến lượt.',
  }
}

export interface PartySummary {
  roleLabel: string
  signed: boolean
  signStatus: string
  method: string | null
  certificate: string | null
}

function shorten(value: string, head = 6, tail = 4): string {
  return value.length <= head + tail + 1
    ? value
    : `${value.slice(0, head)}…${value.slice(-tail)}`
}

export function summarizeParty(party: MobileContractParty): PartySummary {
  const method =
    party.provider === 'smartca'
      ? 'VNPT SmartCA'
      : party.provider === 'platform-consent'
        ? 'Xác nhận điện tử'
        : null
  const signStatus = party.hasSigned
    ? 'Đã ký'
    : party.providerStatus === 'pending'
      ? 'Chờ duyệt trên app SmartCA'
      : party.providerStatus === 'rejected'
        ? 'Đã từ chối ký'
        : 'Chưa ký'
  return {
    roleLabel: party.role === 'tenant' ? 'Khách thuê' : 'Chủ nhà',
    signed: party.hasSigned,
    signStatus,
    method: party.hasSigned ? method : null,
    certificate: party.certificateSerial
      ? shorten(party.certificateSerial)
      : null,
  }
}

const INTEGRITY_LABELS: Record<
  MobileContractDocument['integrity'],
  { label: string; ok: boolean | null }
> = {
  'not-locked': { label: 'Chưa khóa nội dung', ok: null },
  valid: { label: 'Toàn vẹn, khớp bản đã khóa', ok: true },
  mismatch: { label: 'Không khớp bản đã khóa', ok: false },
  unavailable: { label: 'Chưa thể kiểm tra', ok: null },
}

export function describeDocument(document: MobileContractDocument): {
  modeLabel: string
  integrity: { label: string; ok: boolean | null }
  hash: string | null
} {
  return {
    modeLabel:
      document.mode === 'locked'
        ? `Đã khóa · bản ${document.revision}`
        : `Bản nháp · bản ${document.revision}`,
    integrity: INTEGRITY_LABELS[document.integrity],
    hash: document.lockedHash ? shorten(document.lockedHash, 8, 6) : null,
  }
}

const AMENDMENT_STATUS: Record<string, string> = {
  locked: 'Đã khóa nội dung, chờ bản PDF',
  'in-review': 'Đang rà soát',
  draft: 'Bản nháp',
  'pending-signature': 'Chờ hai bên ký',
  effective: 'Đã có hiệu lực',
  'pending-effective': 'Đã ký, chờ ngày hiệu lực',
  rejected: 'Bị từ chối',
  cancelled: 'Đã hủy',
  superseded: 'Đã được thay thế',
}

export function describeAmendment(item: MobileContractAmendmentSummary): {
  title: string
  status: string
  signing: string
} {
  const both = item.tenantSigned && item.landlordSigned
  return {
    title: `Phụ lục #${item.sequence}`,
    status: AMENDMENT_STATUS[item.status] ?? item.status,
    signing: both
      ? 'Hai bên đã ký'
      : item.tenantSigned
        ? 'Khách thuê đã ký, chờ chủ nhà'
        : item.landlordSigned
          ? 'Chủ nhà đã ký, chờ khách thuê'
          : 'Chưa bên nào ký',
  }
}
