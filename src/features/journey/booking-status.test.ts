import { describe, expect, it } from 'vitest'
import { bookingStatusLabel, isBookingCancellable } from './booking-status'

describe('booking status', () => {
  it('hiện đúng nhãn từng trạng thái, không gộp hết vào "Chờ duyệt"', () => {
    expect(bookingStatusLabel('pending')).toBe('Chờ duyệt')
    expect(bookingStatusLabel('confirmed')).toBe('Đã xác nhận')
    expect(bookingStatusLabel('rejected')).toBe('Bị từ chối')
    expect(bookingStatusLabel('cancelled')).toBe('Đã hủy')
    expect(bookingStatusLabel('completed')).toBe('Đã xem')
  })

  it('chỉ cho hủy lịch còn chờ hoặc đã xác nhận', () => {
    expect(isBookingCancellable('pending')).toBe(true)
    expect(isBookingCancellable('confirmed')).toBe(true)
    for (const s of ['rejected', 'cancelled', 'completed', undefined]) {
      expect(isBookingCancellable(s)).toBe(false)
    }
  })
})
