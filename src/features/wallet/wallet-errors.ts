import { ApiClientError } from '@/shared/api/api-client'

const WALLET_ERROR_MESSAGES: Record<string, string> = {
  WALLET_HOLDER_NAME_MISMATCH:
    'Tên chủ tài khoản phải trùng với họ tên trên hồ sơ của bạn.',
  WALLET_BANK_NOT_SUPPORTED: 'Ngân hàng này chưa được hỗ trợ.',
}

const FALLBACK_MESSAGE = 'Không thể liên kết ngân hàng, vui lòng thử lại.'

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
