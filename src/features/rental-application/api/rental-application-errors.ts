import { ApiClientError } from '@/shared/api/api-client'

const GENERIC_SUBMIT_ERROR = 'Không thể gửi yêu cầu thuê. Vui lòng thử lại.'

const SUBMIT_ERROR_MESSAGES: readonly (readonly [string, string])[] = [
  [
    'TERMS_STALE',
    'Điều khoản đã được cập nhật, vui lòng tải lại và xác nhận lại.',
  ],
  ['PACKAGE_STALE', 'Gói thuê đã thay đổi, vui lòng chọn lại gói thuê.'],
  ['LISTING_UNAVAILABLE', 'Căn hộ hiện không nhận hồ sơ mới.'],
  [
    'pending application already exists',
    'Bạn đã có yêu cầu thuê đang chờ xử lý cho căn hộ này.',
  ],
  [
    'RENTAL_RESERVATION_CONFLICT',
    'Căn hộ đã có người giữ chỗ, vui lòng thử lại sau.',
  ],
]

const REJECTION_REASON_LABELS: Record<string, string> = {
  PROPERTY_UNAVAILABLE: 'Căn hộ không còn khả dụng',
  OTHER: 'Lý do khác',
}

const DEFAULT_REJECTION_LABEL = 'Chủ nhà đã từ chối yêu cầu'

export function getRentalApplicationErrorMessage(error: unknown): string {
  if (!(error instanceof ApiClientError)) return GENERIC_SUBMIT_ERROR
  const haystack = `${error.body?.code ?? ''} ${error.body?.message ?? ''} ${error.message}`
  const match = SUBMIT_ERROR_MESSAGES.find(([needle]) =>
    haystack.includes(needle)
  )
  return match ? match[1] : GENERIC_SUBMIT_ERROR
}

export function getRentalRejectionReasonLabel(
  reasonCode: string | null
): string {
  return (
    (reasonCode && REJECTION_REASON_LABELS[reasonCode]) ||
    DEFAULT_REJECTION_LABEL
  )
}
