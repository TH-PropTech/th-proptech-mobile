/** Ngày hẹn dạng hiển thị và giá trị "DD/MM/YYYY" (giờ máy người dùng). */
export interface BookingDateOption {
  label: string
  value: string
}

const WEEKDAYS = [
  'Chủ Nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
]

const pad = (n: number): string => String(n).padStart(2, '0')

/** `count` ngày liên tiếp bắt đầu từ hôm nay, ví dụ "Hôm nay, 05/12", "Thứ Bảy, 06/12". */
export function upcomingBookingDates(
  count: number,
  now: Date = new Date()
): BookingDateOption[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    const short = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`
    const name =
      i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : WEEKDAYS[d.getDay()]!
    return {
      label: `${name}, ${short}`,
      value: `${short}/${d.getFullYear()}`,
    }
  })
}

/** Ghép "DD/MM/YYYY" và "HH:mm" thành thời điểm theo giờ máy người dùng. */
export function bookingSlotDate(date: string, time: string): Date {
  const [day, month, year] = date.split('/').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  return new Date(year!, month! - 1, day!, hour!, minute!)
}

/** Khung giờ đã qua thì không cho chọn (Backend cũng từ chối lịch ở quá khứ). */
export function isPastBookingSlot(
  date: string,
  time: string,
  now: Date = new Date()
): boolean {
  return bookingSlotDate(date, time).getTime() <= now.getTime()
}
