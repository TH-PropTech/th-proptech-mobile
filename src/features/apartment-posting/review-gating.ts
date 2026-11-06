export const COMMITMENT_TEXT = 'Tôi cam kết thông tin cung cấp chính xác 100%.'
export const SUBMIT_LABEL = 'Gửi bài đăng chờ duyệt'
export const RESUBMIT_LABEL = 'Nộp lại & Yêu cầu duyệt'

interface SubmitState {
  agreed: boolean
  submitting: boolean
  title: string
  address: string
  priceMonthly: string
}

/** Như web: phải tích cam kết, không đang gửi, và có tiêu đề/địa chỉ/giá. */
export function canSubmitListing(s: SubmitState): boolean {
  return (
    s.agreed &&
    !s.submitting &&
    s.title.trim() !== '' &&
    s.address.trim() !== '' &&
    s.priceMonthly.trim() !== ''
  )
}
