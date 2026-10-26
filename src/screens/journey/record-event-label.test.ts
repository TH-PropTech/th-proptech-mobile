import { describe, expect, it } from 'vitest'
import { getRecordEventLabel } from './record-event-label'

describe('getRecordEventLabel', () => {
  it('maps known events', () => {
    expect(getRecordEventLabel('KYC_VERIFIED')).toBe('Đã xác thực danh tính')
  })
  it('falls back without leaking the raw code', () => {
    const label = getRecordEventLabel('SOME_NEW_EVENT_CODE')
    expect(label).toBe('Sự kiện hợp đồng')
    expect(label).not.toMatch(/[A-Z]{3,}(_[A-Z0-9]+){2,}/)
  })
})
