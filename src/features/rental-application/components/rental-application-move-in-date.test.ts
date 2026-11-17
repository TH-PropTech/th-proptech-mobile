import { describe, expect, it } from 'vitest'
import {
  addDays,
  buildMonthGrid,
  formatMoveInDate,
  fromMoveInIsoDate,
  isSelectableMoveInDay,
  toMoveInIsoDate,
} from './rental-application-move-in-date'

const today = new Date(2026, 10, 17, 19, 45)

describe('move-in date helpers', () => {
  it('adds days across a month boundary', () => {
    expect(toMoveInIsoDate(addDays(today, 30))).toBe('2026-12-17')
    expect(toMoveInIsoDate(addDays(today, 0))).toBe('2026-11-17')
  })

  it('formats as dd/mm/yyyy with zero padding', () => {
    expect(formatMoveInDate(new Date(2026, 0, 5))).toBe('05/01/2026')
  })

  it('round-trips an iso date', () => {
    const date = fromMoveInIsoDate('2026-12-05')
    expect(date && toMoveInIsoDate(date)).toBe('2026-12-05')
  })

  it.each(['', '5/12/2026', '2026-13-01', '2027-02-31', 'abc'])(
    'rejects "%s" as an iso date',
    value => {
      expect(fromMoveInIsoDate(value)).toBeNull()
    }
  )
})

describe('isSelectableMoveInDay', () => {
  it('allows today even late in the day, and later days', () => {
    expect(isSelectableMoveInDay(new Date(2026, 10, 17), today)).toBe(true)
    expect(isSelectableMoveInDay(new Date(2026, 10, 18), today)).toBe(true)
  })

  it('blocks days before today', () => {
    expect(isSelectableMoveInDay(new Date(2026, 10, 16), today)).toBe(false)
  })
})

describe('buildMonthGrid', () => {
  it('starts weeks on Monday and pads to full weeks (Nov 2026 starts on Sunday)', () => {
    const weeks = buildMonthGrid(2026, 10)
    expect(weeks[0]).toEqual([null, null, null, null, null, null, 1])
    expect(weeks[1]).toEqual([2, 3, 4, 5, 6, 7, 8])
    expect(weeks.every(week => week.length === 7)).toBe(true)
    expect(weeks.flat().filter(Boolean)).toHaveLength(30)
  })

  it('handles a leap-year February', () => {
    const days = buildMonthGrid(2028, 1).flat().filter(Boolean)
    expect(days).toHaveLength(29)
  })
})
