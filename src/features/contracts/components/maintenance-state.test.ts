import { describe, expect, it } from 'vitest'
import {
  canSubmitMaintenance,
  isMaintenanceDescriptionValid,
} from './maintenance-state'

describe('maintenance-state', () => {
  it('chỉ khách thuê của hợp đồng active thấy form gửi', () => {
    expect(canSubmitMaintenance('tenant', 'active')).toBe(true)
    expect(canSubmitMaintenance('tenant', 'awaiting-signature')).toBe(false)
    expect(canSubmitMaintenance('landlord', 'active')).toBe(false)
    expect(canSubmitMaintenance(null, 'active')).toBe(false)
  })

  it('mô tả cần 10 đến 1000 ký tự sau khi bỏ khoảng trắng', () => {
    expect(isMaintenanceDescriptionValid('   hỏng   ')).toBe(false)
    expect(isMaintenanceDescriptionValid('Điều hòa không lạnh')).toBe(true)
    expect(isMaintenanceDescriptionValid('a'.repeat(1001))).toBe(false)
  })
})
