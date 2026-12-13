import { describe, expect, it } from 'vitest'
import type { MobileRentalApplication } from '@/features/rental-application/api/rental-application-api'
import { buildRentalJourneys, progressFlags } from './rental-journey'

const app = (
  over: Partial<MobileRentalApplication>
): MobileRentalApplication => ({
  _id: 'a1',
  apartmentId: '6ae16a95be21052ded0073a2',
  occupants: 1,
  moveInDate: '2026-10-28',
  occupation: 'x',
  hasPets: false,
  status: 'pending',
  reasonCode: null,
  actorTimestamp: null,
  createdAt: '2026-10-01',
  ...over,
})

describe('buildRentalJourneys', () => {
  it('returns an empty list when there are no applications', () => {
    expect(buildRentalJourneys([], {})).toEqual([])
  })

  it('pending application waits for the landlord', () => {
    const [j] = buildRentalJourneys([app({})], {
      '6ae16a95be21052ded0073a2': 'Căn hộ A',
    })
    expect(j?.name).toBe('Căn hộ A')
    expect(j?.statusLabel).toBe('Chờ chủ nhà phản hồi')
    expect(j?.steps.map(s => s.state)).toEqual(['done', 'active', 'upcoming'])
    expect(j?.percent).toBe(33)
    expect(j?.contractId).toBeNull()
  })

  it('accepted application with a contract opens the contract step', () => {
    const [j] = buildRentalJourneys(
      [app({ status: 'accepted', contractId: ' c1 ' })],
      {}
    )
    expect(j?.steps.map(s => s.state)).toEqual(['done', 'done', 'active'])
    expect(j?.contractId).toBe('c1')
    expect(j?.percent).toBe(67)
    expect(j?.name).toBe('Chưa cập nhật')
  })

  it('rejected application is blocked and never leaks the apartment id', () => {
    const [j] = buildRentalJourneys([app({ status: 'rejected' })], {})
    expect(j?.steps[1]).toMatchObject({
      state: 'blocked',
      label: 'Chủ nhà đã từ chối',
    })
    expect(JSON.stringify(j)).not.toContain('6ae16a95')
  })

  it('humanizes unknown statuses', () => {
    const [j] = buildRentalJourneys([app({ status: 'weird_x' as never })], {})
    expect(j?.statusLabel).toBe('Weird x')
  })
})

describe('progressFlags (ký trước, cọc sau)', () => {
  it('does not treat awaiting-signature or fully-signed-pending-deposit as paid', () => {
    expect(progressFlags({ status: 'awaiting-signature' }).depositPaid).toBe(
      false
    )
    expect(
      progressFlags({
        status: 'fully-signed-pending-deposit',
        signedByTenant: true,
        signedByLandlord: true,
      })
    ).toMatchObject({ depositPaid: false, contractSigned: true })
  })
})
