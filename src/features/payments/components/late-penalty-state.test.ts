import { describe, expect, it } from 'vitest'
import {
  accruedInterestNote,
  canPayPayment,
  paymentStatusLabel,
  paymentTypeLabel,
  penaltyBreakdown,
  usesRentEndpoint,
  waivedNote,
} from './late-penalty-state'

describe('paymentStatusLabel', () => {
  it.each([
    ['unpaid', 'Chưa thanh toán'],
    ['paid', 'Đã thanh toán'],
    ['overdue', 'Quá hạn'],
    ['waived', 'Đã miễn'],
  ])('maps %s to a Vietnamese label', (status, label) => {
    expect(paymentStatusLabel(status)).toBe(label)
  })

  it('never returns the raw code for an unknown or missing status', () => {
    expect(paymentStatusLabel('PENDING_REVIEW')).toBe('Không xác định')
    expect(paymentStatusLabel(undefined)).toBe('Không xác định')
  })
})

describe('late penalty helpers for the rent card', () => {
  it('shows days late and provisional interest for an overdue rent invoice', () => {
    expect(
      accruedInterestNote({
        type: 'rent',
        status: 'overdue',
        daysLate: 5,
        accruedLateInterest: 9863,
      })
    ).toBe(
      'Trễ 5 ngày · Lãi tạm tính 9.863 đ. Số tiền được chốt khi thanh toán.'
    )
  })

  it('treats an invoice without a type as rent and omits the interest when the contract has none', () => {
    expect(
      accruedInterestNote({
        status: 'overdue',
        daysLate: 2,
        accruedLateInterest: null,
      })
    ).toBe('Trễ 2 ngày. Số tiền được chốt khi thanh toán.')
  })

  it('shows nothing for an invoice that is not overdue, not rent, or has no days late', () => {
    expect(
      accruedInterestNote({ type: 'rent', status: 'unpaid', daysLate: null })
    ).toBeNull()
    expect(
      accruedInterestNote({ type: 'penalty', status: 'overdue', daysLate: 5 })
    ).toBeNull()
    expect(
      accruedInterestNote({ type: 'rent', status: 'overdue', daysLate: 0 })
    ).toBeNull()
  })

  it('explains how a penalty invoice was calculated and that the platform does not collect it', () => {
    const note = penaltyBreakdown({
      type: 'penalty',
      latePenalty: {
        baseAmount: 5_000_000,
        ratePerYear: 10,
        daysLate: 20,
        dueDateKey: '2026-11-05',
        paidDateKey: '2026-11-25',
      },
    })
    expect(note).toContain('5.000.000 đ × 10%/năm × 20 ngày')
    expect(note).toContain('không thu hộ')
    expect(penaltyBreakdown({ type: 'rent', latePenalty: null })).toBeNull()
    expect(penaltyBreakdown({ type: 'penalty', latePenalty: null })).toBeNull()
  })

  it('routes a penalty invoice through the rent payment endpoint, and only platform fees through the invoice endpoint', () => {
    expect(usesRentEndpoint({ type: 'rent' })).toBe(true)
    expect(usesRentEndpoint({ type: 'penalty' })).toBe(true)
    expect(usesRentEndpoint({})).toBe(true)
    expect(usesRentEndpoint({ type: 'platform-fee' })).toBe(false)
  })

  it('lets the tenant pay only unpaid or overdue invoices, never a paid or waived one', () => {
    expect(canPayPayment({ status: 'unpaid' })).toBe(true)
    expect(canPayPayment({ status: 'overdue' })).toBe(true)
    expect(canPayPayment({ status: 'paid' })).toBe(false)
    expect(canPayPayment({ status: 'waived' })).toBe(false)
  })

  it('labels invoice types and the landlord waiver', () => {
    expect(paymentTypeLabel('penalty')).toBe('Lãi chậm trả')
    expect(paymentTypeLabel(undefined)).toBe('Tiền thuê')
    expect(paymentTypeLabel('other')).toBe('Khoản thanh toán')
    expect(waivedNote({ status: 'waived', waiveReason: 'Khó khăn' })).toBe(
      'Chủ nhà đã miễn: Khó khăn'
    )
    expect(waivedNote({ status: 'waived', waiveReason: null })).toBe(
      'Chủ nhà đã miễn khoản này.'
    )
    expect(waivedNote({ status: 'unpaid', waiveReason: null })).toBeNull()
  })
})
