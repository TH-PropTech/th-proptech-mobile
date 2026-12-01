export interface CalendarCell {
  /** Ngày dạng YYYY-MM-DD. */
  iso: string
  day: number
  inMonth: boolean
}

export interface CalendarMonth {
  year: number
  /** 0-11, giống Date#getMonth. */
  month: number
}

const pad = (n: number): string => String(n).padStart(2, '0')

function isoOf(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Đọc YYYY-MM-DD thành tháng cần hiển thị; null nếu sai định dạng hoặc ngày không có thật. */
export function parseCalendarMonth(iso: string): CalendarMonth | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return null
  const [year, month, day] = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  ]
  const date = new Date(year, month - 1, day)
  if (date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return { year, month: month - 1 }
}

export function shiftCalendarMonth(
  { year, month }: CalendarMonth,
  delta: number
): CalendarMonth {
  const date = new Date(year, month + delta, 1)
  return { year: date.getFullYear(), month: date.getMonth() }
}

/** Lưới các tuần của tháng, tuần bắt đầu từ thứ Hai (thói quen ở Việt Nam). */
export function buildMonthGrid({
  year,
  month,
}: CalendarMonth): CalendarCell[][] {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const weekCount = Math.ceil((offset + daysInMonth) / 7)
  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (_, col) => {
      const date = new Date(year, month, 1 - offset + week * 7 + col)
      return {
        iso: isoOf(date),
        day: date.getDate(),
        inMonth: date.getMonth() === month,
      }
    })
  )
}

/** YYYY-MM-DD -> DD/MM/YYYY; giữ nguyên nếu không đúng định dạng. */
export function formatIsoAsVietnamese(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return match ? `${match[3]}/${match[2]}/${match[1]}` : iso
}
