import { describe, expect, it } from 'vitest'
import {
  formatChangeValue,
  getChangeFieldLabel,
  getChangeRequestActions,
  getChangeRequestStatusLabel,
} from './change-request-state'

describe('change request state', () => {
  it('labels every status in plain Vietnamese', () => {
    expect(getChangeRequestStatusLabel('pending-counterparty')).toBe(
      'Chờ bên còn lại phản hồi'
    )
    expect(getChangeRequestStatusLabel('expired')).toBe('Đã hết hạn')
  })

  it('never shows a raw field code', () => {
    expect(getChangeFieldLabel('terminationNoticeDays')).toBe(
      'Số ngày báo trước khi chấm dứt'
    )
    expect(getChangeFieldLabel('someInternalCode')).toBe('Nội dung khác')
  })

  it('formats money as VND and empty values as "Chưa có"', () => {
    expect(formatChangeValue('monthlyRent', 13_000_000)).toContain('13.000.000')
    expect(formatChangeValue('paymentDay', 5)).toBe('5')
    expect(formatChangeValue('customClauses', null)).toBe('Chưa có')
  })

  it('lets the counterparty accept or reject and the requester withdraw', () => {
    const request = {
      status: 'pending-counterparty',
      requestedBy: 'u1',
    } as const
    expect(getChangeRequestActions(request, 'u2')).toEqual({
      canAccept: true,
      canReject: true,
      canWithdraw: false,
    })
    expect(getChangeRequestActions(request, 'u1')).toEqual({
      canAccept: false,
      canReject: false,
      canWithdraw: true,
    })
  })

  it('offers no action once the request is decided', () => {
    for (const status of [
      'applied',
      'rejected',
      'cancelled',
      'expired',
    ] as const) {
      expect(
        getChangeRequestActions({ status, requestedBy: 'u1' }, 'u2')
      ).toEqual({ canAccept: false, canReject: false, canWithdraw: false })
    }
  })
})
