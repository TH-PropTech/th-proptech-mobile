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
  password: string
  otp: string
  idempotencyKey: string
}

/**
 * Trạng thái ngay sau một lần gửi yêu cầu ký SmartCA (thành công hay lỗi).
 * Mật khẩu/OTP luôn bị xóa khỏi bộ nhớ. `idempotencyKey` chỉ đổi khi phiên
 * đã kết thúc (terminal); `status=null` nghĩa là request lỗi trước khi có
 * trạng thái, nên khóa cũ được giữ để lần thử tiếp theo coi là cùng một ý định.
 */
export function resolvePostSubmitState(
  status: MobileSmartCaStatus | null,
  previousIdempotencyKey: string
): SmartCaPostSubmitState {
  return {
    password: '',
    otp: '',
    idempotencyKey:
      status && isTerminalSmartCaStatus(status)
        ? createSmartCaIdempotencyKey()
        : previousIdempotencyKey,
  }
}
