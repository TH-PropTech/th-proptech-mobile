import type { MobileSmartCaStatus } from '../api/contracts-api'

export function createSmartCaIdempotencyKey(): string {
  return `mobile-smartca-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function isTerminalSmartCaStatus(status: MobileSmartCaStatus): boolean {
  return (
    status === 'signed' ||
    status === 'rejected' ||
    status === 'expired' ||
    status === 'cancelled'
  )
}

export interface SmartCaPostSubmitState {
  idempotencyKey: string
}

/**
 * Trạng thái ngay sau một lần gửi yêu cầu ký SmartCA (thành công hay lỗi).
 * `idempotencyKey` chỉ đổi khi phiên đã kết thúc (terminal); `status=null`
 * nghĩa là request lỗi trước khi có trạng thái, nên khóa cũ được giữ để lần
 * thử tiếp theo coi là cùng một ý định.
 */
export function resolvePostSubmitState(
  status: MobileSmartCaStatus | null,
  previousIdempotencyKey: string
): SmartCaPostSubmitState {
  return {
    idempotencyKey:
      status && isTerminalSmartCaStatus(status)
        ? createSmartCaIdempotencyKey()
        : previousIdempotencyKey,
  }
}

/** Thời gian còn lại tới `expiresAt`; giá trị không hợp lệ coi như đã hết hạn. */
export function getSmartCaRemainingMs(expiresAt: string, now: number): number {
  const expiry = Date.parse(expiresAt)
  if (Number.isNaN(expiry)) return 0
  return Math.max(0, expiry - now)
}

/** Định dạng `mm:ss`, làm tròn lên theo giây để không hiện `00:00` khi còn thời gian. */
export function formatSmartCaCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export type SmartCaReconciliationSignal =
  | 'native-callback'
  | 'foreground'
  | 'manual'
  | 'expiry'

export interface SmartCaReconciliationState {
  reconciliationInFlight: boolean
  lastReconciliationAt: number | null
  expiryHandled: boolean
}

export interface SmartCaReconciliationPlan {
  shouldStart: boolean
  state: SmartCaReconciliationState
}

const FOREGROUND_COOLDOWN_MS = 5_000

export function createSmartCaReconciliationState(): SmartCaReconciliationState {
  return {
    reconciliationInFlight: false,
    lastReconciliationAt: null,
    expiryHandled: false,
  }
}

export function planSmartCaReconciliation(
  state: SmartCaReconciliationState,
  signal: SmartCaReconciliationSignal,
  now: number
): SmartCaReconciliationPlan {
  if (state.reconciliationInFlight) return { shouldStart: false, state }
  if (signal === 'expiry' && state.expiryHandled) {
    return { shouldStart: false, state }
  }
  if (
    signal === 'foreground' &&
    state.lastReconciliationAt !== null &&
    now - state.lastReconciliationAt < FOREGROUND_COOLDOWN_MS
  ) {
    return { shouldStart: false, state }
  }
  return {
    shouldStart: true,
    state: {
      reconciliationInFlight: true,
      lastReconciliationAt: now,
      expiryHandled: state.expiryHandled || signal === 'expiry',
    },
  }
}

export function completeSmartCaReconciliation(
  state: SmartCaReconciliationState
): SmartCaReconciliationState {
  return { ...state, reconciliationInFlight: false }
}
