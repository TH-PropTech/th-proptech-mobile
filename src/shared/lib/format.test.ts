import { describe, expect, it } from 'vitest'
import { formatMonthlyRent, maskCitizenId } from './format'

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
