/** Chọn nhanh ngày chuyển vào, bên cạnh lịch. */
export const MOVE_IN_QUICK_PICKS = [
  { days: 0, label: 'Hôm nay' },
  { days: 3, label: '+3 ngày' },
  { days: 7, label: '+1 tuần' },
  { days: 14, label: '+2 tuần' },
  { days: 30, label: '+1 tháng' },
] as const

export const MOVE_IN_WEEKDAY_LABELS = [
  'T2',
  'T3',
  'T4',
  'T5',
  'T6',
  'T7',
  'CN',
] as const

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/** `dd/mm/yyyy`: định dạng hiển thị cho người dùng Việt Nam. */
export function formatMoveInDate(date: Date): string {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`
}

/** `yyyy-mm-dd` theo giờ địa phương: định dạng gửi lên API. */
export function toMoveInIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Đọc lại `yyyy-mm-dd` (giờ địa phương); `null` nếu không phải chuỗi ngày hợp lệ. */
export function fromMoveInIsoDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const [year, month, day] = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  ]
  const date = new Date(year, month - 1, day)
  const isRealDate =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  return isRealDate ? date : null
}

export function addDays(from: Date, days: number): Date {
  const base = startOfDay(from)
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + days)
}

/** Ngày từ hôm nay trở đi mới được chọn. */
export function isSelectableMoveInDay(date: Date, today: Date): boolean {
  return startOfDay(date).getTime() >= startOfDay(today).getTime()
}

/**
 * Lưới tháng, tuần bắt đầu từ thứ Hai. `month` tính từ 0. Ô trống là `null`.
 * Mỗi tuần luôn đủ 7 ô để dàn hàng không bị lệch.
 */
export function buildMonthGrid(
  year: number,
  month: number
): (number | null)[][] {
  const leading = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (number | null)[] = [
    ...Array<null>(leading).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks: (number | null)[][] = []
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7))
  }
  return weeks
}
