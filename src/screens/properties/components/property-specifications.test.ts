import { describe, expect, it, vi } from 'vitest'
import type { PropertyDetail } from '@/domain/types'

import { buildSpecRows } from './property-specifications'
vi.mock('react-native', () => ({ Text: 'Text', View: 'View' }))

const base = {
  direction: 'Đông',
  balconyDirection: '',
  furniture: '  ',
  moveInTime: undefined,
  electricity: 'Giá nhà nước',
  water: 'Giá nhà nước',
} as unknown as PropertyDetail

describe('buildSpecRows', () => {
  it('marks empty, blank and missing fields as "Chưa cập nhật"', () => {
    const rows = buildSpecRows(base)
    const byLabel = Object.fromEntries(rows.map(r => [r.label, r]))
    expect(byLabel['Hướng ban công']).toMatchObject({
      value: 'Chưa cập nhật',
      missing: true,
    })
    expect(byLabel['Tình trạng bàn giao']?.missing).toBe(true)
    expect(byLabel['Thời gian dọn vào']?.value).toBe('Chưa cập nhật')
  })

  it('keeps real values untouched', () => {
    const rows = buildSpecRows(base)
    expect(rows[0]).toEqual({
      label: 'Hướng nhà',
      value: 'Đông',
      missing: false,
    })
    expect(rows).toHaveLength(6)
  })
})
