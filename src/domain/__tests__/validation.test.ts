import { describe, expect, it } from 'vitest'
import {
  validateConsultation,
  validateLogin,
  validateRegistration,
} from '../validation'

describe('form validation', () => {
  it('rejects an invalid login email', () => {
    expect(
      validateLogin({ email: 'invalid-email', password: '12345678' }),
    ).toEqual({ email: 'Email chưa đúng định dạng.' })
  })

  it('requires matching secure registration passwords', () => {
    expect(
      validateRegistration({
        fullName: 'Nguyễn Minh Anh',
        phone: '0912345678',
        email: 'minhanh@example.com',
        citizenId: '001234567890',
        password: 'password-1',
        confirmPassword: 'password-2',
        acceptedTerms: true,
      }),
    ).toMatchObject({ confirmPassword: 'Mật khẩu xác nhận chưa khớp.' })
  })

  it('accepts a complete consultation request', () => {
    expect(
      validateConsultation({
        fullName: 'Nguyễn Minh Anh',
        phone: '0912345678',
        interest: 'Căn hộ 2 phòng ngủ',
        message: '',
      }),
    ).toEqual({})
  })
})
