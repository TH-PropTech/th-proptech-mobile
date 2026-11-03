export interface DateParts {
  day: number | null
  month: number | null
  year: number | null
}

/** Days in a month; leap years handled, and 31 while the month is not chosen yet. */
export function daysInMonth(month: number | null, year: number | null): number {
  if (month === null) return 31
  return new Date(year ?? 2000, month, 0).getDate()
}

/** Splits `DD/MM/YYYY` into numbers; anything that does not parse leaves every part null. */
export function splitDmy(value: string): DateParts {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim())
  if (!match) return { day: null, month: null, year: null }
  return {
    day: Number(match[1]),
    month: Number(match[2]),
    year: Number(match[3]),
  }
}

/**
 * Joins the parts into `DD/MM/YYYY` once all three are chosen; '' while incomplete.
 * The day is clamped, so switching from 31 Jan to Feb gives 28 or 29 Feb, never an invalid date.
 */
export function joinDmy(parts: DateParts): string {
  const { day, month, year } = parts
  if (day === null || month === null || year === null) return ''
  const safeDay = Math.min(day, daysInMonth(month, year))
  return `${String(safeDay).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`
}

/** Years newest-first, from `maxYear` down to `minYear`. */
export function yearRange(minYear: number, maxYear: number): number[] {
  return Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i)
}
