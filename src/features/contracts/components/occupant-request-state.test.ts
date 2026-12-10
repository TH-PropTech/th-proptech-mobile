import { describe, expect, it } from 'vitest'
import {
  getOccupantStatusLabel,
  hasOccupantRoom,
  parseDisplayDate,
  summarizeOccupantRequest,
  validateOccupantForm,
} from './occupant-request-state'

const valid = {
  fullName: 'Nguyễn Văn B',
  birthYear: '1995',
  relationship: 'Anh trai',
  moveInDate: '01/02/2030',
  reason: 'Chuyển đến ở cùng',
  surcharge: '300000',
  idPhotoCount: 1,
}
const now = new Date('2030-01-01')

describe('validateOccupantForm', () => {
  it('accepts a complete form within the limit', () => {
    expect(validateOccupantForm(valid, 2, 4, now)).toEqual({})
  })

  it('rejects when the apartment limit is reached', () => {
    expect(validateOccupantForm(valid, 4, 4, now).limit).toBe(
      'Căn hộ này cho phép tối đa 4 người ở.'
    )
  })

  it('treats a null limit as unlimited', () => {
    expect(hasOccupantRoom(50, null)).toBe(true)
  })

  it('reports missing fields and photo', () => {
    const errors = validateOccupantForm(
      { ...valid, fullName: ' ', reason: '', idPhotoCount: 0, surcharge: '-1' },
      1,
      4,
      now
    )
    expect(Object.keys(errors).sort()).toEqual([
      'fullName',
      'idPhotos',
      'reason',
      'surcharge',
    ])
  })
})

describe('parseDisplayDate', () => {
  it('converts dd/mm/yyyy to yyyy-mm-dd', () => {
    expect(parseDisplayDate('01/02/2030')).toBe('2030-02-01')
  })

  it('rejects ISO input and dates that do not exist', () => {
    expect(parseDisplayDate('2030-02-01')).toBeNull()
    expect(parseDisplayDate('31/02/2030')).toBeNull()
  })
})

describe('summarizeOccupantRequest', () => {
  it('adds one person and the surcharge', () => {
    expect(summarizeOccupantRequest(2, 8000000, 300000)).toEqual({
      totalAfter: 3,
      newRent: 8300000,
    })
  })
})

describe('getOccupantStatusLabel', () => {
  it('labels the counter-offer step for the tenant', () => {
    expect(getOccupantStatusLabel('pending-tenant')).toContain('bạn phản hồi')
  })
})
