import { describe, expect, it, vi } from 'vitest'
import { ApiClientError } from '@/shared/api/api-client'
import { refundErrorMessage } from './RefundViaMocbank'

vi.mock('react-native', () => ({ Linking: { openURL: vi.fn() } }))
vi.mock('@/shared/api/api-client', () => ({
  ApiClientError: class ApiClientError extends Error {
    constructor(
      message: string,
      readonly status: number,
      readonly body: { code: string; message: string } | null
    ) {
      super(message)
    }
  },
}))
vi.mock('@/features/payments/api/payments-api', () => ({
  initMobileDepositRefund: vi.fn(),
}))
vi.mock('@/features/wallet/api/wallet-api', () => ({
  getMobileWallet: vi.fn(),
  linkMobileWallet: vi.fn(),
}))

describe('refundErrorMessage', () => {
  it('turns backend codes into Vietnamese and hides unknown codes', () => {
    const error = (code: string): ApiClientError =>
      new ApiClientError(code, 409, { code, message: code })
    expect(
      refundErrorMessage(error('TENANT_WALLET_NOT_LINKED'), 'x')
    ).toContain('chưa liên kết Ví Mộc')
    expect(refundErrorMessage(error('SOMETHING_ELSE'), 'Dự phòng')).toBe(
      'Dự phòng'
    )
    expect(refundErrorMessage(new Error('boom'), 'Dự phòng')).toBe('Dự phòng')
  })
})
