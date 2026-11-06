import { describe, expect, it } from 'vitest'
import { maxOccupantsError, suggestMaxOccupants } from './occupancy'

describe('suggestMaxOccupants', () => {
  it.each([
    [65, 2, 4],
    [30, 1, 2],
    [10, 3, 1],
    [500, 20, 20],
    [65, 0, 1],
  ])('area %d, %d bedrooms -> %d', (area, beds, expected) => {
    expect(suggestMaxOccupants(area, beds)).toBe(expected)
  })

  it.each([
    [0, 2],
    [-5, 2],
    [NaN, 2],
    [65, -1],
    [65, NaN],
  ])('returns null for area %d, bedrooms %d', (area, beds) => {
    expect(suggestMaxOccupants(area, beds)).toBeNull()
  })
})

describe('maxOccupantsError', () => {
  it.each(['', '  ', '1', '20', '4'])('accepts %j', v => {
    expect(maxOccupantsError(v)).toBeNull()
  })
  it.each(['0', '21', '2.5', 'abc', '-1'])('rejects %j', v => {
    expect(maxOccupantsError(v)).toBe('Số người ở tối đa phải từ 1 đến 20.')
  })
})
