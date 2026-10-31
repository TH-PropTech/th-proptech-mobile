import { describe, expect, it } from 'vitest'
import {
  ledgerEventLabel,
  ledgerNetworkLabel,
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
})
