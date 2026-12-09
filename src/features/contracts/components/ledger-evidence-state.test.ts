import { describe, expect, it } from 'vitest'
import {
  ledgerEventLabel,
  ledgerNetworkLabel,
  ledgerStatusLabel,
} from './ledger-evidence-state'

describe('ledger evidence presentation', () => {
  it('labels network mode', () => {
    expect(ledgerNetworkLabel('simulation')).toBe('Chế độ thử nghiệm')
    expect(ledgerNetworkLabel('fabric')).toBe('Lưu trữ chống sửa đổi')
  })

  it('labels the new evidence families and safely falls back for future events', () => {
    expect(ledgerEventLabel('GOVERNANCE_SNAPSHOT_PUBLISHED')).toBe(
      'Điều khoản áp dụng'
    )
    expect(ledgerEventLabel('MOVE_IN_SETTLED')).toBe('Quyết toán nhận nhà')
    expect(ledgerEventLabel('HANDOVER_RECORDED')).toBe('Bàn giao nhận nhà')
    expect(ledgerEventLabel('<new_event>')).toBe('new event')
  })

  it('labels every ledger status in Vietnamese and hides unknown raw codes', () => {
    expect(ledgerStatusLabel('confirmed-fabric')).toBe('Đã xác nhận lưu trữ')
    expect(ledgerStatusLabel('not-requested')).toBe('Chưa yêu cầu ghi nhận')
    expect(ledgerStatusLabel('integrity-mismatch')).toBe(
      'Nội dung không khớp bản đã chốt'
    )
    expect(ledgerStatusLabel('brand-new')).toBe('Không xác định')
  })
})
