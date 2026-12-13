import { ApiClientError } from '@/shared/api/api-client'

const GENERIC_SUBMIT_ERROR = 'Không thể gửi yêu cầu thuê. Vui lòng thử lại.'

/** Tin quá hạn đăng (30 ngày kể từ khi duyệt) và chủ nhà chưa đăng lại. */
export const LISTING_EXPIRED_MESSAGE =
  'Tin đăng đã hết hạn, chủ nhà chưa đăng lại. Vui lòng quay lại sau.'

const SUBMIT_ERROR_MESSAGES: readonly (readonly [string, string])[] = [
  [
    'TERMS_STALE',
    'Điều khoản đã được cập nhật, vui lòng tải lại và xác nhận lại.',
  ],
  ['PACKAGE_STALE', 'Gói thuê đã thay đổi, vui lòng chọn lại gói thuê.'],
  ['LISTING_EXPIRED', LISTING_EXPIRED_MESSAGE],
  ['LISTING_UNAVAILABLE', 'Căn hộ hiện không nhận hồ sơ mới.'],
  [
    'pending application already exists',
    'Bạn đã có yêu cầu thuê đang chờ xử lý cho căn hộ này.',
  ],
  [
    'RENTAL_RESERVATION_CONFLICT',
    'Căn hộ đã có người giữ chỗ, vui lòng thử lại sau.',
  ],
  [
    'Move-in date must not be in the past',
    'Ngày dọn vào không được trước hôm nay.',
  ],
  [
    'Cannot apply to your own listing',
    'Bạn không thể thuê căn hộ của chính mình.',
  ],
  [
    'APPLICATION_OCCUPANTS_MISMATCH',
    'Số người ở không khớp với danh sách người ở cùng.',
  ],
  [
    'PLATFORM_FEE_QUOTE_STALE',
    'Biểu phí dịch vụ đã thay đổi, vui lòng tải lại và xác nhận lại phí.',
  ],
  [
    'PLATFORM_FEE_ACK_REQUIRED',
    'Vui lòng xác nhận phí dịch vụ trước khi gửi yêu cầu thuê.',
  ],
  [
    'PAYMENT_CYCLE_NOT_ALLOWED',
    'Kỳ thanh toán đã chọn không được gói thuê này cho phép.',
  ],
  [
    'APPLICATION_VIEWING_INVALID',
    'Mã lịch xem căn hộ không hợp lệ hoặc không phải của bạn.',
  ],
  [
    'RENTAL_REVIEW_ACKNOWLEDGEMENT_REQUIRED',
    'Vui lòng đọc và xác nhận các mục lưu ý trước khi gửi.',
  ],
  ['RENTAL_FLOW_DISABLED', 'Luồng đăng ký thuê đang tạm bảo trì.'],
  [
    'FLOW_CONFIG_STALE',
    'Quy trình thuê đã được cập nhật, vui lòng tải lại và thử lại.',
  ],
]

const VIETNAMESE_TEXT = /[À-ỹ]/

const REJECTION_REASON_LABELS: Record<string, string> = {
  PROPERTY_UNAVAILABLE: 'Căn hộ không còn khả dụng',
  SELF_LEASE_DATA_CLEANUP: 'Dữ liệu thử nghiệm tự thuê đã được dọn',
  OTHER: 'Lý do khác',
}

const DEFAULT_REJECTION_LABEL = 'Chủ nhà đã từ chối yêu cầu'

export function getRentalApplicationErrorMessage(error: unknown): string {
  if (!(error instanceof ApiClientError)) return GENERIC_SUBMIT_ERROR
  const haystack = `${error.body?.code ?? ''} ${error.body?.message ?? ''} ${error.message}`
  const match = SUBMIT_ERROR_MESSAGES.find(([needle]) =>
    haystack.includes(needle)
  )
  if (match) return match[1]
  // Lỗi 4xx do quy tắc nghiệp vụ (ví dụ giới hạn ngày vào ở) đã có câu tiếng Việt từ máy chủ: hiện nguyên văn
  // để người dùng biết cần sửa gì, thay vì câu chung chung.
  const serverMessage = error.body?.message
  if (
    error.status >= 400 &&
    error.status < 500 &&
    typeof serverMessage === 'string' &&
    VIETNAMESE_TEXT.test(serverMessage)
  ) {
    return serverMessage
  }
  return GENERIC_SUBMIT_ERROR
}

export function getRentalRejectionReasonLabel(
  reasonCode: string | null
): string {
  return (
    (reasonCode && REJECTION_REASON_LABELS[reasonCode]) ||
    DEFAULT_REJECTION_LABEL
  )
}
