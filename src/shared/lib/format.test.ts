import { describe, expect, it } from 'vitest'
import {
  formatMonthlyRent,
  formatVndDigits,
  maskCitizenId,
  sanitizeVndDigits,
} from './format'

describe('formatMonthlyRent', () => {
  it('shows the full amount instead of a "triệu" shorthand', () => {
    expect(formatMonthlyRent(0.5)).toBe('500.000 ₫/tháng')
    expect(formatMonthlyRent(10)).toBe('10.000.000 ₫/tháng')
  })

  it('rounds floating point noise from the millions conversion', () => {
    expect(formatMonthlyRent(18.000000001)).toBe('18.000.000 ₫/tháng')
  })

  it('handles zero', () => {
    expect(formatMonthlyRent(0)).toBe('0 ₫/tháng')
  })

  it('never uses the "triệu" shorthand', () => {
    expect(formatMonthlyRent(25)).not.toContain('triệu')
  })
})

describe('maskCitizenId', () => {
  it('hides the middle digits of a 12-digit id', () => {
    const masked = maskCitizenId('012093005678')
    expect(masked).toBe('0120 •••• 5678')
    expect(masked).not.toContain('012093005678')
  })

  it('leaves very short values unchanged', () => {
    expect(maskCitizenId('1234')).toBe('1234')
  })
})

describe('VND input helpers', () => {
  it('keeps digits only and caps the length', () => {
    expect(sanitizeVndDigits('12.500.000 ₫')).toBe('12500000')
    expect(sanitizeVndDigits('1234567890123456')).toBe('123456789012')
  })

  it('groups digits for display', () => {
    expect(formatVndDigits('12500000')).toBe('12.500.000')
    expect(formatVndDigits('')).toBe('')
  })
})
