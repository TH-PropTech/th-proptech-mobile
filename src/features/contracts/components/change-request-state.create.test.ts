import { describe, expect, it } from 'vitest'
import {
  describeChangeRequestError,
  formatMoneyDigits,
  isMoneyField,
  newChangeRequestKey,
  parseChangeInput,
  toMoneyDigits,
} from './change-request-state'

describe('parseChangeInput', () => {
  it('parses numbers and rejects empty or non-numeric input', () => {
    expect(parseChangeInput('number', ' 5000000 ')).toBe(5000000)
    expect(parseChangeInput('number', '')).toBeUndefined()
    expect(parseChangeInput('number', 'abc')).toBeUndefined()
  })

  it('trims text and rejects blank text', () => {
    expect(parseChangeInput('text', '  Không hút thuốc  ')).toBe(
      'Không hút thuốc'
    )
    expect(parseChangeInput('text', '   ')).toBeUndefined()
  })
})

describe('describeChangeRequestError', () => {
  it('explains known backend codes in Vietnamese', () => {
    expect(
      describeChangeRequestError(new Error('CONTRACT_CONTENT_LOCKED'))
    ).toContain('đã khóa nội dung')
    expect(
      describeChangeRequestError(new Error('CONTRACT_REVISION_STALE'))
    ).toContain('vừa được cập nhật')
    expect(
      describeChangeRequestError(new Error('CONTRACT_CHANGE_REQUEST_NO_CHANGE'))
    ).toContain('giống giá trị hiện tại')
  })

  it('falls back to a generic message for unknown errors', () => {
    expect(describeChangeRequestError(new Error('???'))).toContain(
      'Không gửi được yêu cầu'
    )
    expect(describeChangeRequestError('x')).toContain('Không gửi được yêu cầu')
  })
})

describe('newChangeRequestKey', () => {
  it('returns a different key each time', () => {
    expect(newChangeRequestKey()).not.toBe(newChangeRequestKey())
  })
})

describe('money input helpers', () => {
  it('groups thousands and keeps the stored value as plain digits', () => {
    expect(isMoneyField('monthlyRent')).toBe(true)
    expect(isMoneyField('paymentDay')).toBe(false)
    expect(formatMoneyDigits('5000000')).toBe('5.000.000')
    expect(formatMoneyDigits('')).toBe('')
    expect(toMoneyDigits('5.000.000 ₫')).toBe('5000000')
  })
})
