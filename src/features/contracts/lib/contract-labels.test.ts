import { describe, expect, it } from 'vitest'
import {
  displayOrNotUpdated,
  getContractStatusLabel,
  getRentalApplicationStatusLabel,
  humanizeCode,
} from './contract-labels'

describe('contract-labels', () => {
  it('maps known contract and application statuses', () => {
    expect(getContractStatusLabel('active')).toBe('Đang hiệu lực')
    expect(getContractStatusLabel('awaiting-signature')).toBe('Chờ ký')
    expect(getRentalApplicationStatusLabel('accepted')).toBe('Đã chấp nhận')
    expect(getRentalApplicationStatusLabel('rejected')).toBe('Đã từ chối')
  })

  it('humanizes unknown codes instead of showing the raw value', () => {
    expect(getContractStatusLabel('SOME_NEW_STATE')).toBe('Some new state')
    expect(getRentalApplicationStatusLabel('on-hold')).toBe('On hold')
  })

  it('humanizeCode falls back for empty input', () => {
    expect(humanizeCode('  ')).toBe('Chưa cập nhật')
  })

  it('shows "Chưa cập nhật" for missing names', () => {
    expect(displayOrNotUpdated(undefined)).toBe('Chưa cập nhật')
    expect(displayOrNotUpdated(null)).toBe('Chưa cập nhật')
    expect(displayOrNotUpdated('  ')).toBe('Chưa cập nhật')
    expect(displayOrNotUpdated('Căn hộ A')).toBe('Căn hộ A')
    expect(displayOrNotUpdated('')).toBe('Chưa cập nhật')
    expect(displayOrNotUpdated(' x ')).toBe('x')
  })
})
