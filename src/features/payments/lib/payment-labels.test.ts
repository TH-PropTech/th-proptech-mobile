import { describe, expect, it } from 'vitest'
import { formatPaymentDescription } from './payment-labels'

describe('formatPaymentDescription', () => {
  it('maps Rent YYYY-MM to Vietnamese month label', () => {
    expect(formatPaymentDescription('Rent 2028-05')).toBe(
      'Tiền thuê tháng 05/2028'
    )
  })

  it('handles boundary months 01 and 12', () => {
    expect(formatPaymentDescription('Rent 2027-01')).toBe(
      'Tiền thuê tháng 01/2027'
    )
    expect(formatPaymentDescription('Rent 2027-12')).toBe(
      'Tiền thuê tháng 12/2027'
    )
  })

  it('trims surrounding whitespace before matching', () => {
    expect(formatPaymentDescription('  Rent 2028-05 ')).toBe(
      'Tiền thuê tháng 05/2028'
    )
  })

  it('keeps other strings unchanged', () => {
    expect(formatPaymentDescription('Phí dịch vụ tháng 5')).toBe(
      'Phí dịch vụ tháng 5'
    )
  })

  it('keeps malformed rent strings unchanged', () => {
    expect(formatPaymentDescription('Rent 2028-13')).toBe('Rent 2028-13')
    expect(formatPaymentDescription('Rent 2028-00')).toBe('Rent 2028-00')
    expect(formatPaymentDescription('Rent 2028-5')).toBe('Rent 2028-5')
    expect(formatPaymentDescription('Rent 2028-05 extra')).toBe(
      'Rent 2028-05 extra'
    )
  })

  it('is safe for empty, null and undefined', () => {
    expect(formatPaymentDescription('')).toBe('')
    expect(formatPaymentDescription(null)).toBe('')
    expect(formatPaymentDescription(undefined)).toBe('')
  })
})
