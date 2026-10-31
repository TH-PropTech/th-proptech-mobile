import { describe, expect, it } from 'vitest'
import type { MobileRentalApplication } from '../api/rental-application-api'
import { describeRentalApplication } from './rental-application-view'

const base: MobileRentalApplication = {
  _id: 'app1',
  apartmentId: '6ae16a95be21052ded0073a2',
  occupants: 1,
  moveInDate: '2026-10-28T00:00:00.000Z',
  occupation: 'dev',
  hasPets: false,
  status: 'accepted',
  reasonCode: null,
  actorTimestamp: null,
  createdAt: '2026-10-01T00:00:00.000Z',
  packageSnapshot: {
    packageId: 'p',
    version: 1,
    durationMonths: 24,
    monthlyRent: 1,
    resolvedDepositAmount: 1,
  },
}

describe('describeRentalApplication', () => {
  it('uses the apartment title and a Vietnamese status label', () => {
    const view = describeRentalApplication(base, {
      [base.apartmentId]: 'Căn hộ test 1',
    })
    expect(view.name).toBe('Căn hộ test 1')
    expect(view.statusLabel).toBe('Đã chấp nhận')
    expect(view.summary).toContain('1 người · 24 tháng · Chuyển vào')
  })

  it('never leaks the Mongo id when the title is missing', () => {
    const view = describeRentalApplication(base, {})
    expect(view.name).toBe('Chưa cập nhật')
    expect(JSON.stringify(view)).not.toContain(base.apartmentId)
    expect(
      describeRentalApplication(base, { [base.apartmentId]: null }).name
    ).toBe('Chưa cập nhật')
  })

  it('falls back for missing package and invalid dates', () => {
    const view = describeRentalApplication(
      {
        ...base,
        packageSnapshot: null,
        moveInDate: 'bad',
        status: 'weird_x' as MobileRentalApplication['status'],
      },
      {}
    )
    expect(view.summary).toBe(
      '1 người · Chưa cập nhật · Chuyển vào Chưa cập nhật'
    )
    expect(view.statusLabel).toBe('Weird x')
  })
})
