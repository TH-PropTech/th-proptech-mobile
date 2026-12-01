import { describe, expect, it } from 'vitest'
import {
  buildMonthGrid,
  formatIsoAsVietnamese,
  parseCalendarMonth,
  shiftCalendarMonth,
} from './calendar-grid'

describe('calendar-grid', () => {
  it('starts weeks on Monday and fills the first row with the previous month', () => {
    // 01/12/2026 là thứ Ba nên ô đầu tiên là thứ Hai 30/11/2026.
    const grid = buildMonthGrid({ year: 2026, month: 11 })

    expect(grid[0]?.[0]).toEqual({ iso: '2026-11-30', day: 30, inMonth: false })
    expect(grid[0]?.[1]).toEqual({ iso: '2026-12-01', day: 1, inMonth: true })
    expect(grid.every(week => week.length === 7)).toBe(true)
  })

  it('contains every day of the month exactly once', () => {
    const days = buildMonthGrid({ year: 2028, month: 1 })
      .flat()
      .filter(cell => cell.inMonth)

    expect(days).toHaveLength(29)
    expect(days.at(-1)?.iso).toBe('2028-02-29')
  })

  it('shifts across year boundaries', () => {
    expect(shiftCalendarMonth({ year: 2026, month: 11 }, 1)).toEqual({
      year: 2027,
      month: 0,
    })
    expect(shiftCalendarMonth({ year: 2026, month: 0 }, -1)).toEqual({
      year: 2025,
      month: 11,
    })
  })

  it('parses only real calendar dates', () => {
    expect(parseCalendarMonth('2026-12-01')).toEqual({ year: 2026, month: 11 })
    expect(parseCalendarMonth('2026-02-30')).toBeNull()
    expect(parseCalendarMonth('12/01/2026')).toBeNull()
  })

  it('formats an ISO date for Vietnamese readers', () => {
    expect(formatIsoAsVietnamese('2026-12-01')).toBe('01/12/2026')
    expect(formatIsoAsVietnamese('abc')).toBe('abc')
  })
})
