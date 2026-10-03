import type {
  MobileSmartCaSigningSession,
  MobileSmartCaStatus,
} from '../api/contracts-api'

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

/** Khớp chu kỳ poll của web và `SMARTCA_POLLING_INTERVAL_MS` phía backend. */
export const SMARTCA_POLL_INTERVAL_MS = 3000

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

export interface SmartCaPollingOptions {
  expiresAt: string
  poll: () => Promise<MobileSmartCaSigningSession>
  onSession: (session: MobileSmartCaSigningSession) => void
  onError?: (error: unknown) => void
  intervalMs?: number
}

/**
 * Tự poll trạng thái phiên ký cho tới khi phiên kết thúc, quá `expiresAt`
 * hoặc gọi hàm dừng được trả về. Không chồng request; lỗi tạm thời được báo
 * qua `onError` rồi thử lại ở lần kế tiếp; kết quả đến sau khi dừng bị bỏ qua.
 */
export function startSmartCaPolling(
  options: SmartCaPollingOptions
): () => void {
  const { expiresAt, poll, onSession, onError } = options
  const intervalMs = options.intervalMs ?? SMARTCA_POLL_INTERVAL_MS
  let stopped = false
  let inFlight = false
  let timer: ReturnType<typeof setInterval> | undefined

  const stop = (): void => {
    stopped = true
    if (timer !== undefined) clearInterval(timer)
  }

  if (getSmartCaRemainingMs(expiresAt, Date.now()) === 0) {
    stopped = true
    return stop
  }

  const tick = async (): Promise<void> => {
    if (stopped || inFlight) return
    if (getSmartCaRemainingMs(expiresAt, Date.now()) === 0) {
      stop()
      return
    }
    inFlight = true
    try {
      const session = await poll()
      if (stopped) return
      onSession(session)
      if (isTerminalSmartCaStatus(session.status)) stop()
    } catch (error: unknown) {
      if (!stopped) onError?.(error)
    } finally {
      inFlight = false
    }
  }

  timer = setInterval(() => void tick(), intervalMs)
  return stop
}
