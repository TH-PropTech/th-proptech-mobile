import { describe, expect, it } from 'vitest'
import {
  displayOrNotUpdated,
  getContractStatusLabel,
  getContractStatusTone,
  getRentalApplicationStatusLabel,
  groupContracts,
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

  it('maps all 9 contract statuses and unknown codes to semantic badge tones', () => {
    expect(getContractStatusTone('active')).toBe('success')
    expect(getContractStatusTone('deposit-pending')).toBe('warning')
    expect(getContractStatusTone('deposit-paid')).toBe('warning')
    expect(getContractStatusTone('awaiting-signature')).toBe('warning')
    expect(getContractStatusTone('fully-signed-pending-deposit')).toBe(
      'warning'
    )
    expect(getContractStatusTone('cancelled')).toBe('danger')
    expect(getContractStatusTone('completed')).toBe('muted')
    expect(getContractStatusTone('terminated')).toBe('muted')
    expect(getContractStatusTone('draft')).toBe('muted')
    expect(getContractStatusTone('SOME_NEW_STATE')).toBe('muted')
    expect(getContractStatusTone('')).toBe('muted')
  })

  it('groupContracts handles empty, single-group, and mixed lists preserving API order', () => {
    expect(groupContracts([])).toEqual({ active: [], finished: [] })

    const onlyActive = [
      { id: '1', status: 'draft' },
      { id: '2', status: 'active' },
    ]
    expect(groupContracts(onlyActive)).toEqual({
      active: onlyActive,
      finished: [],
    })

    const onlyFinished = [
      { id: '3', status: 'completed' },
      { id: '4', status: 'cancelled' },
    ]
    expect(groupContracts(onlyFinished)).toEqual({
      active: [],
      finished: onlyFinished,
    })

    const mixed = [
      { id: 'a1', status: 'awaiting-signature' },
      { id: 'f1', status: 'completed' },
      { id: 'a2', status: 'active' },
      { id: 'f2', status: 'terminated' },
      { id: 'a3', status: 'deposit-pending' },
      { id: 'f3', status: 'cancelled' },
    ]
    expect(groupContracts(mixed)).toEqual({
      active: [
        { id: 'a1', status: 'awaiting-signature' },
        { id: 'a2', status: 'active' },
        { id: 'a3', status: 'deposit-pending' },
      ],
      finished: [
        { id: 'f1', status: 'completed' },
        { id: 'f2', status: 'terminated' },
        { id: 'f3', status: 'cancelled' },
      ],
    })
  })
})
