import { describe, expect, it } from 'vitest'
import {
  ledgerEventLabel,
  ledgerNetworkLabel,
  ledgerStatusLabel,
  shouldShowBlockNumber,
} from './ledger-evidence-state'

describe('ledger evidence presentation', () => {
  it('labels network and hides simulation block numbers', () => {
    expect(ledgerNetworkLabel('simulation')).toBe('Chế độ thử nghiệm')
    expect(ledgerNetworkLabel('fabric')).toBe('Lưu vết chống sửa đổi')
    expect(shouldShowBlockNumber('simulation', 12)).toBe(false)
    expect(shouldShowBlockNumber('fabric', 12)).toBe(true)
  })

  it('labels the new evidence families and safely falls back for future events', () => {
    expect(ledgerEventLabel('GOVERNANCE_SNAPSHOT_PUBLISHED')).toBe(
      'Điều khoản áp dụng'
    )
    expect(ledgerEventLabel('MOVE_IN_SETTLED')).toBe('Quyết toán nhận nhà')
    expect(ledgerEventLabel('HANDOVER_RECORDED')).toBe('Bàn giao nhận nhà')
    expect(ledgerEventLabel('<new_event>')).toBe('new event')
  })

  it('labels every ledger status in Vietnamese and keeps unknown ones visible', () => {
    expect(ledgerStatusLabel('confirmed-fabric')).toBe(
      'Đã xác nhận trên sổ cái'
    )
    expect(ledgerStatusLabel('not-requested')).toBe('Chưa yêu cầu ghi nhận')
    expect(ledgerStatusLabel('integrity-mismatch')).toBe(
      'Nội dung không khớp bản đã khóa'
    )
    expect(ledgerStatusLabel('brand-new')).toBe('brand-new')
  })
})
