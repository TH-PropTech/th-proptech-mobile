import { describe, expect, it } from 'vitest'
import {
  formatDateTime,
  formatPeriodKey,
  formatMonthlyRent,
  formatVnd,
  formatVndDigits,
  maskCitizenId,
  sanitizeVndDigits,
} from './format'

describe('formatVnd', () => {
  it('formats VND amounts as "1.000.000 ₫"', () => {
    expect(formatVnd(1_000_000)).toBe('1.000.000 ₫')
    expect(formatVnd(10)).toBe('10 ₫')
    expect(formatVnd(0)).toBe('0 ₫')
  })
})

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

describe('formatDateTime / formatPeriodKey', () => {
  it('formats date-time as dd/mm/yyyy HH:mm in Vietnam time without seconds', () => {
    expect(formatDateTime('2026-12-09T03:05:42Z')).toBe('09/12/2026 10:05')
  })

  it('returns a dash for empty or invalid date-time', () => {
    expect(formatDateTime(null)).toBe('—')
    expect(formatDateTime('nope')).toBe('—')
  })

  it('formats period keys as tháng MM/YYYY and keeps unknown input', () => {
    expect(formatPeriodKey('2026-12')).toBe('tháng 12/2026')
    expect(formatPeriodKey('abc')).toBe('abc')
  })
})
