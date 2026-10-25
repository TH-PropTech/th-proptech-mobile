import { ApiClientError } from '@/shared/api/api-client'

const WALLET_ERROR_MESSAGES: Record<string, string> = {
  WALLET_HOLDER_NAME_MISMATCH:
    'Tên chủ ví phải trùng với họ tên trên hồ sơ của bạn.',
  WALLET_NOT_FOUND: 'Không tìm thấy ví Ví Mộc với số tài khoản này.',
  MOCBANK_UNAVAILABLE:
    'Không kết nối được Ví Mộc để xác minh, vui lòng thử lại.',
}

const FALLBACK_MESSAGE = 'Không thể liên kết ví, vui lòng thử lại.'

export function describeWalletError(error: unknown): string {
  if (!(error instanceof ApiClientError)) return FALLBACK_MESSAGE
  const details: unknown = error.body?.details
  const code =
    typeof details === 'object' && details !== null && 'code' in details
      ? (details as { code: unknown }).code
      : null
  return typeof code === 'string'
    ? (WALLET_ERROR_MESSAGES[code] ?? FALLBACK_MESSAGE)
    : FALLBACK_MESSAGE
}

export function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} VND`
}
