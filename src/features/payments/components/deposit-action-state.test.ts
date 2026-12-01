import { describe, expect, it } from 'vitest'
import {
  getDepositStatusLabel,
  isDepositConflict,
  isDepositProviderUnsupported,
  resolveDepositCardMode,
} from './deposit-action-state'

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

describe('resolveDepositCardMode', () => {
  const consentFlow = {
    activeStage: 'document',
    nextActions: [
      { action: 'CONSENT_DEPOSIT', enabled: true, stage: 'deposit' },
    ],
  }

  it('hides every action once the contract is cancelled or terminated', () => {
    for (const contractStatus of ['cancelled', 'terminated'] as const) {
      const card = resolveDepositCardMode({
        agreementStatus: 'draft',
        contractStatus,
        viewerRole: 'tenant',
        flow: consentFlow,
      })
      expect(card.mode).toBe('ended')
    }
    expect(
      resolveDepositCardMode({
        agreementStatus: 'cancelled',
        viewerRole: 'tenant',
        flow: consentFlow,
      }).mode
    ).toBe('ended')
  })

  it('never gives the landlord a consent or pay button', () => {
    const card = resolveDepositCardMode({
      agreementStatus: 'draft',
      viewerRole: 'landlord',
      flow: consentFlow,
    })
    expect(card.mode).toBe('readonly')
    expect(card.note).toContain('khách thuê')
  })

  it('offers consent to the tenant only when the server says it is their turn', () => {
    const turn = resolveDepositCardMode({
      agreementStatus: 'draft',
      viewerRole: 'tenant',
      flow: consentFlow,
    })
    expect(turn.mode).toBe('consent')
    expect(turn.note).toContain('chưa phải là trả tiền')
    expect(turn.note).toContain('Điều 328 Bộ luật Dân sự 2015')

    const notYet = resolveDepositCardMode({
      agreementStatus: 'draft',
      viewerRole: 'tenant',
      flow: { activeStage: 'document', nextActions: [] },
    })
    expect(notYet.mode).toBe('readonly')
    expect(notYet.note).toContain('Chưa đến bước đặt cọc')
  })

  it('opens payment for the tenant after consent and keeps legacy servers working', () => {
    expect(
      resolveDepositCardMode({
        agreementStatus: 'accepted',
        viewerRole: 'tenant',
        flow: { activeStage: 'deposit', nextActions: [] },
      }).mode
    ).toBe('pay')
    expect(
      resolveDepositCardMode({
        agreementStatus: 'draft',
        viewerRole: 'tenant',
        flow: null,
      }).mode
    ).toBe('consent')
  })

  it('is read-only once the deposit is paid', () => {
    expect(
      resolveDepositCardMode({
        agreementStatus: 'paid',
        viewerRole: 'tenant',
        flow: { activeStage: 'ledger', nextActions: [] },
      })
    ).toEqual({ mode: 'readonly', note: null })
  })
})
