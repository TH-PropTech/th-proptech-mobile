import { describe, expect, it } from 'vitest'
import {
  formatListingArea,
  formatListingPrice,
  getStatusConfig,
} from './posting-status-format'

describe('formatListingPrice', () => {
  it('formats VND number', () => {
    expect(formatListingPrice(12500000)).toMatch(
      /^12[.,\s]500[.,\s]000 ₫\/tháng$/
    )
  })
  it('accepts numeric string', () => {
    expect(formatListingPrice('8000000')).toContain('₫/tháng')
  })
  it.each([undefined, null, '', 'abc', NaN, Infinity])(
    'guards non-finite %s',
    v => {
      expect(formatListingPrice(v)).toBe('Chưa cập nhật')
      expect(formatListingPrice(v)).not.toContain('NaN')
    }
  )
})

describe('formatListingArea', () => {
  it('formats number', () => expect(formatListingArea(65)).toBe('65 m²'))
  it('formats string without duplicating unit', () => {
    expect(formatListingArea('65 m²')).toBe('65 m²')
    expect(formatListingArea('65')).toBe('65 m²')
  })
  it.each([undefined, null, '', 'abc'])('guards invalid %s', v =>
    expect(formatListingArea(v)).toBe('Chưa cập nhật')
  )
})

describe('getStatusConfig', () => {
  it.each([
    ['pending', 'Chờ duyệt'],
    ['available', 'Hoạt động'],
    ['rejected', 'Bị từ chối'],
    ['expired', 'Hết hạn'],
    ['unavailable', 'Tạm ẩn'],
    ['updating', 'Đang cập nhật'],
    ['rented', 'Đã cho thuê'],
  ])('labels %s', (status, text) => {
    expect(getStatusConfig(status).text).toBe(text)
  })
  it('never leaks unknown/invalid codes', () => {
    expect(getStatusConfig('SOME_NEW_CODE').text).toBe('Không xác định')
    expect(getStatusConfig(undefined).text).toBe('Không xác định')
  })
})
