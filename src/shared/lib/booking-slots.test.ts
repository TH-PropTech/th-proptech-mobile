import { describe, expect, it } from 'vitest'
import {
  bookingSlotDate,
  isPastBookingSlot,
  upcomingBookingDates,
} from './booking-slots'

describe('booking slots', () => {
  const now = new Date(2026, 11, 5, 15, 0) // Thứ Bảy 05/12/2026 15:00

  it('sinh ngày bắt đầu từ hôm nay, không dùng ngày cố định', () => {
    expect(upcomingBookingDates(3, now)).toEqual([
      { label: 'Hôm nay, 05/12', value: '05/12/2026' },
      { label: 'Ngày mai, 06/12', value: '06/12/2026' },
      { label: 'Thứ Hai, 07/12', value: '07/12/2026' },
    ])
  })

  it('qua tháng và năm đúng', () => {
    const dates = upcomingBookingDates(3, new Date(2026, 11, 31, 8))
    expect(dates.map(d => d.value)).toEqual([
      '31/12/2026',
      '01/01/2027',
      '02/01/2027',
    ])
  })

  it('ghép ngày giờ thành Date hợp lệ để gửi ISO lên Backend', () => {
    const d = bookingSlotDate('06/12/2026', '09:30')
    expect(Number.isNaN(d.getTime())).toBe(false)
    expect([d.getDate(), d.getMonth(), d.getHours(), d.getMinutes()]).toEqual([
      6, 11, 9, 30,
    ])
  })

  it('khung giờ đã qua hôm nay bị khóa, ngày mai thì không', () => {
    expect(isPastBookingSlot('05/12/2026', '14:30', now)).toBe(true)
    expect(isPastBookingSlot('05/12/2026', '15:00', now)).toBe(true)
    expect(isPastBookingSlot('05/12/2026', '16:00', now)).toBe(false)
    expect(isPastBookingSlot('06/12/2026', '09:30', now)).toBe(false)
  })
})
