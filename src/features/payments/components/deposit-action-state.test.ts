import { describe, expect, it } from 'vitest'
import type { MobileDepositEscrow } from '../api/payments-api'
import {
  getDepositEscrowLabel,
  getDepositEscrowStage,
  getDepositStatusLabel,
  isDepositConflict,
  isDepositProviderUnsupported,
} from './deposit-action-state'

const held: MobileDepositEscrow = { status: 'HELD' }
const withSettlement = (
  kind: 'release' | 'refund',
  state: 'requested' | 'settled' | 'failed'
): MobileDepositEscrow => ({ status: 'HELD', settlement: { kind, state } })

describe('isDepositConflict', () => {
  it('recognizes a 409 as a reload condition', () => {
    expect(isDepositConflict({ status: 409 })).toBe(true)
    expect(isDepositConflict({ status: 422 })).toBe(false)
  })

  it('rejects non-objects', () => {
    expect(isDepositConflict(null)).toBe(false)
    expect(isDepositConflict('409')).toBe(false)
  })
})

describe('isDepositProviderUnsupported', () => {
  it('matches 422 DEPOSIT_PROVIDER_NOT_SUPPORTED', () => {
    expect(
      isDepositProviderUnsupported({
        status: 422,
        body: { code: 'DEPOSIT_PROVIDER_NOT_SUPPORTED', message: 'x' },
      })
    ).toBe(true)
  })

  it('rejects other codes, other statuses, null body and non-objects', () => {
    expect(
      isDepositProviderUnsupported({ status: 422, body: { code: 'OTHER' } })
    ).toBe(false)
    expect(
      isDepositProviderUnsupported({
        status: 409,
        body: { code: 'DEPOSIT_PROVIDER_NOT_SUPPORTED' },
      })
    ).toBe(false)
    expect(isDepositProviderUnsupported({ status: 422, body: null })).toBe(
      false
    )
    expect(isDepositProviderUnsupported(undefined)).toBe(false)
  })
})

describe('getDepositStatusLabel', () => {
  it('maps known statuses to plain Vietnamese', () => {
    expect(getDepositStatusLabel('payment-pending')).toBe('Đang chờ thanh toán')
    expect(getDepositStatusLabel('released')).toBe('Đã chuyển cho chủ nhà')
    expect(getDepositStatusLabel('refunded')).toBe('Đã hoàn cho khách thuê')
  })

  it('never returns the raw code for an unknown status', () => {
    const label = getDepositStatusLabel('some-new-status')
    expect(label).toBe('Đang cập nhật')
    expect(label).not.toContain('some-new-status')
  })

  it('has no raw enum text in any label', () => {
    for (const status of [
      'draft',
      'accepted',
      'payment-pending',
      'paid',
      'applied-to-lease-security',
      'released',
      'refunded',
      'cancelled',
      'expired',
    ]) {
      const label = getDepositStatusLabel(status)
      expect(label).not.toMatch(/[A-Z]{3,}(_[A-Z0-9]+)+/)
      expect(label).not.toContain(status)
    }
  })
})

describe('getDepositEscrowStage', () => {
  it('is null for a legacy deposit without escrow', () => {
    expect(getDepositEscrowStage('paid', null)).toBeNull()
    expect(getDepositEscrowStage('paid', undefined)).toBeNull()
  })

  it('is null while escrow is still awaiting payment', () => {
    expect(
      getDepositEscrowStage('payment-pending', { status: 'AWAITING_PAYMENT' })
    ).toBeNull()
  })

  it('is held when funded and not settling', () => {
    expect(getDepositEscrowStage('paid', held)).toBe('held')
    expect(getDepositEscrowStage('applied-to-lease-security', held)).toBe(
      'held'
    )
  })

  it('reports in-progress release and refund, including failed attempts', () => {
    const stage = getDepositEscrowStage
    expect(stage('paid', withSettlement('release', 'requested'))).toBe(
      'releasing'
    )
    expect(stage('paid', withSettlement('release', 'failed'))).toBe('releasing')
    expect(stage('paid', withSettlement('refund', 'requested'))).toBe(
      'refunding'
    )
    expect(stage('paid', withSettlement('refund', 'failed'))).toBe('refunding')
  })

  it('reports settled release and refund', () => {
    expect(
      getDepositEscrowStage('paid', withSettlement('release', 'settled'))
    ).toBe('released')
    expect(
      getDepositEscrowStage('paid', withSettlement('refund', 'settled'))
    ).toBe('refunded')
  })

  it('trusts terminal agreement status over escrow data', () => {
    expect(getDepositEscrowStage('released', null)).toBe('released')
    expect(getDepositEscrowStage('refunded', held)).toBe('refunded')
  })

  it('treats a bank-side auto refund as refunded before the agreement catches up', () => {
    expect(getDepositEscrowStage('paid', { status: 'AUTO_REFUNDED' })).toBe(
      'refunded'
    )
  })

  it('does not guess when escrow is settled without settlement info', () => {
    expect(getDepositEscrowStage('paid', { status: 'SETTLED' })).toBeNull()
  })
})

describe('getDepositEscrowLabel', () => {
  it('uses the agreed plain-language labels', () => {
    expect(getDepositEscrowLabel('paid', held)).toBe('Đang ký quỹ')
    expect(
      getDepositEscrowLabel('paid', withSettlement('release', 'requested'))
    ).toBe('Đang chuyển cho chủ nhà')
    expect(getDepositEscrowLabel('released', held)).toBe(
      'Đã chuyển cho chủ nhà'
    )
    expect(getDepositEscrowLabel('refunded', held)).toBe(
      'Đã hoàn cho khách thuê'
    )
  })

  it('is null when there is nothing to show', () => {
    expect(getDepositEscrowLabel('paid', null)).toBeNull()
  })
})
