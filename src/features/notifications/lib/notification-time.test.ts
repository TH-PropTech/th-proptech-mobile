import { describe, expect, it } from 'vitest'
import { formatNotificationTime } from './notification-time'

const NOW = new Date('2026-10-25T10:00:00.000Z')

describe('formatNotificationTime', () => {
  it('dưới 1 phút: Vừa xong', () => {
    expect(formatNotificationTime('2026-10-25T09:59:30.000Z', NOW)).toBe(
      'Vừa xong'
    )
  })

  it('thời điểm ở tương lai (lệch đồng hồ) vẫn là Vừa xong', () => {
    expect(formatNotificationTime('2026-10-25T10:05:00.000Z', NOW)).toBe(
      'Vừa xong'
    )
  })

  it('theo phút, biên 59 phút', () => {
    expect(formatNotificationTime('2026-10-25T09:55:00.000Z', NOW)).toBe(
      '5 phút trước'
    )
    expect(formatNotificationTime('2026-10-25T09:01:00.000Z', NOW)).toBe(
      '59 phút trước'
    )
  })

  it('theo giờ, biên 23 giờ', () => {
    expect(formatNotificationTime('2026-10-25T09:00:00.000Z', NOW)).toBe(
      '1 giờ trước'
    )
    expect(formatNotificationTime('2026-10-24T11:00:00.000Z', NOW)).toBe(
      '23 giờ trước'
    )
  })

  it('từ 24 giờ: ngày giờ đầy đủ dd/MM/yyyy HH:mm theo giờ địa phương', () => {
    const local = new Date(2026, 8, 5, 7, 4)
    expect(formatNotificationTime(local.toISOString(), NOW)).toBe(
      '05/09/2026 07:04'
    )
  })

  it('chuỗi ngày không hợp lệ: trả chuỗi rỗng, không hiện Invalid Date', () => {
    expect(formatNotificationTime('không phải ngày', NOW)).toBe('')
  })
})
