import { describe, expect, it } from 'vitest'
import { daysInMonth, joinDmy, splitDmy, yearRange } from './kyc-date-parts'

describe('kyc date parts', () => {
  it('knows month lengths including leap years', () => {
    expect(daysInMonth(null, null)).toBe(31)
    expect(daysInMonth(2, 2004)).toBe(29)
    expect(daysInMonth(2, 2003)).toBe(28)
    expect(daysInMonth(4, 2000)).toBe(30)
    expect(daysInMonth(2, null)).toBe(29)
  })

  it('splits a DD/MM/YYYY string and rejects anything else', () => {
    expect(splitDmy('22/10/2004')).toEqual({ day: 22, month: 10, year: 2004 })
    expect(splitDmy('')).toEqual({ day: null, month: null, year: null })
    expect(splitDmy('2004-10-22')).toEqual({
      day: null,
      month: null,
      year: null,
    })
  })

  it('joins only complete dates and clamps the day to the month', () => {
    expect(joinDmy({ day: 5, month: 3, year: 1999 })).toBe('05/03/1999')
    expect(joinDmy({ day: 31, month: 2, year: 2003 })).toBe('28/02/2003')
    expect(joinDmy({ day: 31, month: 2, year: 2004 })).toBe('29/02/2004')
    expect(joinDmy({ day: 5, month: null, year: 1999 })).toBe('')
  })

  it('lists years newest first', () => {
    expect(yearRange(2000, 2003)).toEqual([2003, 2002, 2001, 2000])
  })
})
