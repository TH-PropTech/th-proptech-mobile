import { describe, expect, it, vi } from 'vitest'
import { ApiClientError } from '@/shared/api/api-client'
import {
  getRentalApplicationErrorMessage,
  getRentalRejectionReasonLabel,
} from './rental-application-errors'

// The real api-client pulls in react-native, which vitest cannot parse.
vi.mock('@/shared/api/api-client', () => ({
  ApiClientError: class ApiClientError extends Error {
    constructor(
      message: string,
      readonly status: number,
      readonly body: unknown
    ) {
      super(message)
    }
  },
}))

const conflict = (code: string, message = code): ApiClientError =>
  new ApiClientError(message, 409, { code, message })

describe('getRentalApplicationErrorMessage', () => {
  it('tells the tenant when the listing expired and was not reposted', () => {
    expect(getRentalApplicationErrorMessage(conflict('LISTING_EXPIRED'))).toBe(
      'Tin đăng đã hết hạn, chủ nhà chưa đăng lại. Vui lòng quay lại sau.'
    )
  })

  it('translates the known English business errors', () => {
    expect(
      getRentalApplicationErrorMessage(
        new ApiClientError('Move-in date must not be in the past', 400, null)
      )
    ).toBe('Ngày chuyển vào không được trước hôm nay.')
    expect(
      getRentalApplicationErrorMessage(
        new ApiClientError('Cannot apply to your own listing', 400, null)
      )
    ).toBe('Bạn không thể thuê căn hộ của chính mình.')
  })

  it('shows a Vietnamese 4xx server message as is, so the user knows what to fix', () => {
    const message = 'Ngày vào ở không được vượt quá 90 ngày tính từ hôm nay'
    expect(
      getRentalApplicationErrorMessage(
        new ApiClientError(message, 400, { code: 'HTTP_400', message })
      )
    ).toBe(message)
  })

  it('keeps the generic text for a 5xx even if the message is Vietnamese', () => {
    expect(
      getRentalApplicationErrorMessage(
        new ApiClientError('Lỗi máy chủ', 500, {
          code: 'HTTP_500',
          message: 'Lỗi máy chủ',
        })
      )
    ).toBe('Không thể gửi yêu cầu thuê. Vui lòng thử lại.')
  })

  it('maps stale terms to a Vietnamese reload prompt', () => {
    expect(getRentalApplicationErrorMessage(conflict('TERMS_STALE'))).toBe(
      'Điều khoản đã được cập nhật, vui lòng tải lại và xác nhận lại.'
    )
  })

  it('maps stale terms when only the message carries the code', () => {
    expect(
      getRentalApplicationErrorMessage(
        new ApiClientError('TERMS_STALE', 409, null)
      )
    ).toBe('Điều khoản đã được cập nhật, vui lòng tải lại và xác nhận lại.')
  })

  it('maps stale package, unavailable listing and duplicate pending application', () => {
    expect(getRentalApplicationErrorMessage(conflict('PACKAGE_STALE'))).toBe(
      'Gói thuê đã thay đổi, vui lòng chọn lại gói thuê.'
    )
    expect(
      getRentalApplicationErrorMessage(conflict('LISTING_UNAVAILABLE'))
    ).toBe('Căn hộ hiện không nhận hồ sơ mới.')
    expect(
      getRentalApplicationErrorMessage(
        conflict('CONFLICT', 'A pending application already exists')
      )
    ).toBe('Bạn đã có yêu cầu thuê đang chờ xử lý cho căn hộ này.')
  })

  it('falls back to a generic Vietnamese message without leaking codes', () => {
    const generic = 'Không thể gửi yêu cầu thuê. Vui lòng thử lại.'
    expect(
      getRentalApplicationErrorMessage(conflict('SOMETHING_ELSE_STALE'))
    ).toBe(generic)
    expect(getRentalApplicationErrorMessage(new Error('boom'))).toBe(generic)
    expect(getRentalApplicationErrorMessage(undefined)).toBe(generic)
  })

  it('never renders an upper-snake code for known or unknown errors', () => {
    const codes = [
      'TERMS_STALE',
      'PACKAGE_STALE',
      'LISTING_UNAVAILABLE',
      'RENTAL_RESERVATION_CONFLICT',
      'UNKNOWN_BACKEND_CODE',
    ]
    for (const code of codes) {
      const text = getRentalApplicationErrorMessage(conflict(code))
      expect(text).not.toMatch(/[A-Z]{3,}(_[A-Z0-9]+){1,}/)
    }
  })
})

describe('getRentalRejectionReasonLabel', () => {
  it('maps known reason codes and humanizes unknown ones', () => {
    expect(getRentalRejectionReasonLabel('PROPERTY_UNAVAILABLE')).toBe(
      'Căn hộ không còn khả dụng'
    )
    expect(getRentalRejectionReasonLabel('OTHER')).toBe('Lý do khác')
    expect(getRentalRejectionReasonLabel('SOME_NEW_CODE')).toBe(
      'Chủ nhà đã từ chối yêu cầu'
    )
    expect(getRentalRejectionReasonLabel(null)).toBe(
      'Chủ nhà đã từ chối yêu cầu'
    )
  })
})

describe('fee and acknowledgement errors', () => {
  const apiError = (message: string): ApiClientError =>
    new ApiClientError(message, 409, { message } as never)

  it('explains a stale fee quote instead of the generic message', () => {
    expect(
      getRentalApplicationErrorMessage(apiError('PLATFORM_FEE_QUOTE_STALE'))
    ).toContain('Biểu phí dịch vụ đã thay đổi')
  })

  it('asks for the fee confirmation when it is missing', () => {
    expect(
      getRentalApplicationErrorMessage(apiError('PLATFORM_FEE_ACK_REQUIRED'))
    ).toContain('xác nhận phí dịch vụ')
  })
})
