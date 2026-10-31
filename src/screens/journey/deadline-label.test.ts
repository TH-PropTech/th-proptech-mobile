import { describe, expect, it } from 'vitest'
import { describeDeadline } from './deadline-label'

const NOW = new Date('2026-10-30T00:00:00+07:00')

describe('describeDeadline', () => {
  it('flags a past deadline as overdue', () => {
    const note = describeDeadline('2026-06-18T12:00:00+07:00', NOW)
    expect(note?.overdue).toBe(true)
    expect(note?.label).toContain('Đã quá hạn')
    expect(note?.label).toContain('18/06/2026')
  })

  it('shows a normal deadline for a future date', () => {
    const note = describeDeadline('2026-12-01T12:00:00+07:00', NOW)
    expect(note).toEqual({ overdue: false, label: 'Hạn thanh toán 01/12/2026' })
  })

  it('is not overdue exactly at the boundary instant', () => {
    expect(describeDeadline(NOW.toISOString(), NOW)?.overdue).toBe(false)
  })

  it('returns null for missing or invalid dates', () => {
    expect(describeDeadline(undefined, NOW)).toBeNull()
    expect(describeDeadline('', NOW)).toBeNull()
    expect(describeDeadline('not-a-date', NOW)).toBeNull()
  })
})
