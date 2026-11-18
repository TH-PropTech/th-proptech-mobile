import { describe, expect, it } from 'vitest'
import {
  buildOptionalApplicationFields,
  INITIAL_RENTAL_DETAILS,
  resolveOccupantLimit,
  validateRentalDetails,
  type RentalDetails,
} from './rental-application-details'

const NOW = new Date(2026, 10, 18)

function details(overrides: Partial<RentalDetails> = {}): RentalDetails {
  return {
    ...INITIAL_RENTAL_DETAILS,
    moveInDate: '2026-11-20',
    occupation: 'Kỹ sư',
    ...overrides,
  }
}

describe('validateRentalDetails', () => {
  it('passes a valid minimal form', () => {
    expect(validateRentalDetails(details(), undefined, null, NOW)).toEqual({})
  })

  it('caps occupants at the smaller of apartment and flow limit', () => {
    expect(resolveOccupantLimit(10, 4)).toEqual({ max: 4, fromApartment: true })
    expect(
      validateRentalDetails(details({ occupants: 5 }), undefined, 4, NOW)
    ).toEqual({ occupants: 'Căn hộ này cho phép tối đa 4 người ở.' })
  })

  it('rejects past move-in date and lead-day bounds', () => {
    expect(
      validateRentalDetails(
        details({ moveInDate: '2026-11-17' }),
        undefined,
        null,
        NOW
      ).moveInDate
    ).toBeDefined()
    expect(
      validateRentalDetails(
        details({ moveInDate: '2026-11-19' }),
        { minMoveInLeadDays: 3 },
        null,
        NOW
      ).moveInDate
    ).toContain('ít nhất 3 ngày')
    expect(
      validateRentalDetails(
        details({ moveInDate: '2027-03-01' }),
        { maxMoveInLeadDays: 30 },
        null,
        NOW
      ).moveInDate
    ).toContain('vượt quá 30 ngày')
  })

  it('limits occupation and notes length', () => {
    const errors = validateRentalDetails(
      details({ occupation: 'x'.repeat(201), notes: 'y'.repeat(11) }),
      { notesMaxLength: 10 },
      null,
      NOW
    )
    expect(errors.occupation).toBeDefined()
    expect(errors.notes).toContain('10')
  })

  it('requires occupant detail count to match and be complete', () => {
    const base = details({ occupants: 3 })
    const short = {
      ...base,
      occupantsDetail: [{ fullName: 'A', birthYear: 1990, relationship: 'Vợ' }],
    }
    expect(
      validateRentalDetails(short, undefined, null, NOW).occupantsDetail
    ).toContain('đủ số người ở cùng')
    const incomplete = {
      ...base,
      occupantsDetail: [
        { fullName: 'A', birthYear: 1990, relationship: 'Vợ' },
        { fullName: '', birthYear: 1990, relationship: 'Con' },
      ],
    }
    expect(
      validateRentalDetails(incomplete, undefined, null, NOW).occupantsDetail
    ).toContain('từng người ở')
  })

  it('counts only co-occupants: the applicant is not in the list', () => {
    const complete = details({
      occupants: 2,
      occupantsDetail: [{ fullName: 'A', birthYear: 1990, relationship: 'Vợ' }],
    })
    expect(
      validateRentalDetails(complete, undefined, null, NOW).occupantsDetail
    ).toBeUndefined()
  })

  it('requires emergency contact all-or-nothing', () => {
    const partial = details({
      emergencyContact: { fullName: 'B', relationship: '', phone: '' },
    })
    expect(
      validateRentalDetails(partial, undefined, null, NOW).emergencyContact
    ).toBeDefined()
  })
})

describe('buildOptionalApplicationFields', () => {
  it('omits everything the user left empty', () => {
    expect(buildOptionalApplicationFields(details(), true)).toEqual({})
  })

  it('emits filled optional fields and drops zero vehicles', () => {
    const fields = buildOptionalApplicationFields(
      details({
        notes: ' ghi chú ',
        vehicleCounts: { motorbike: 2, car: 0, bicycle: 1 },
        viewingBookingId: ' bk1 ',
        emergencyContact: {
          fullName: 'B',
          relationship: 'Anh',
          phone: '0900000000',
        },
      }),
      true
    )
    expect(fields).toEqual({
      notes: 'ghi chú',
      vehicles: [
        { type: 'motorbike', quantity: 2 },
        { type: 'bicycle', quantity: 1 },
      ],
      viewingBookingId: 'bk1',
      emergencyContact: {
        fullName: 'B',
        relationship: 'Anh',
        phone: '0900000000',
      },
    })
  })

  it('drops notes when the landlord disabled them', () => {
    expect(
      buildOptionalApplicationFields(details({ notes: 'x' }), false)
    ).toEqual({})
  })
})
