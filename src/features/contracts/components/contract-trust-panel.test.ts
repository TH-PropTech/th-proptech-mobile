import { describe, expect, it } from 'vitest'
import type { MobileContractView } from '../api/contracts-api'
import {
  canMobileSignerStartSigning,
  getMobileContractGatePresentation,
  getMobileDepositEscrowPresentation,
  getMobileSmartCaStatusPresentation,
} from './contract-trust-state'

const baseView: MobileContractView = {
  contract: {
    id: 'contract-1',
    code: 'HD-1',
    status: 'awaiting-signature',
    executionPolicy: {
      policyId: 'deposit-first',
      version: 1,
      strategy: 'DEPOSIT_FIRST',
      depositConfirmed: true,
      activationReady: false,
      nextAction: 'Cần đủ hai chữ ký SmartCA.',
    },
  },
  document: {
    mode: 'locked',
    revision: 4,
    lockedAt: '2026-09-01T00:00:00.000Z',
    lockedHash: 'a'.repeat(64),
    templateVersion: 'lease-vn@7',
    canonicalArtifact: {
      artifactId: 'artifact-1',
      revision: 4,
      templateKey: 'lease-vn',
      templateVersion: 7,
      artifactHash: 'a'.repeat(64),
      contentType: 'application/pdf',
    },
    integrity: 'valid',
  },
  parties: {
    tenant: {
      id: 'tenant-1',
      name: 'Tenant',
      role: 'tenant',
      hasSigned: false,
    },
    landlord: {
      id: 'landlord-1',
      name: 'Landlord',
      role: 'landlord',
      hasSigned: false,
    },
  },
  actions: {
    canDownloadArtifact: true,
    signingEligibility: { eligible: true, reasonCode: null, message: null },
  },
  access: {
    canReadWorkspace: true,
    canSign: true,
    isOriginalParticipant: true,
    isSuccessorOwner: false,
  },
  ledger: {
    networkMode: 'fabric',
    status: 'not-requested',
    txHash: null,
  },
}

describe('mobile contract trust panel state helpers', () => {
  it('maps pending, signed, rejected, and expired sessions to truthful guidance', () => {
    expect(getMobileSmartCaStatusPresentation('pending').retryable).toBe(false)
    expect(
      getMobileSmartCaStatusPresentation('pending-user-confirmation').label
    ).toMatch(/chờ xác nhận/i)
    expect(getMobileSmartCaStatusPresentation('signed').label).toMatch(/Đã ký/i)
    expect(getMobileSmartCaStatusPresentation('rejected').guidance).toMatch(
      /không chuyển sang OTP/i
    )
    expect(getMobileSmartCaStatusPresentation('expired').retryable).toBe(true)
  })

  it('allows only the authorized unsigned participant to start signing', () => {
    expect(canMobileSignerStartSigning(baseView, 'tenant')).toBe(true)
    expect(canMobileSignerStartSigning(baseView, 'landlord')).toBe(true)
    expect(
      canMobileSignerStartSigning(
        { ...baseView, access: { ...baseView.access!, canSign: false } },
        'tenant'
      )
    ).toBe(false)
    expect(
      canMobileSignerStartSigning(
        {
          ...baseView,
          parties: {
            ...baseView.parties,
            tenant: { ...baseView.parties.tenant, hasSigned: true },
          },
        },
        'tenant'
      )
    ).toBe(false)
  })

  it('explains both execution orders and separates pending deposit from active', () => {
    expect(
      getMobileContractGatePresentation('awaiting-signature', {
        ...baseView.contract.executionPolicy,
        strategy: 'DEPOSIT_FIRST',
        depositConfirmed: false,
        nextAction: null,
      }).guidance
    ).toContain('Xác nhận khoản cọc trước')
    expect(
      getMobileContractGatePresentation('fully-signed-pending-deposit', {
        ...baseView.contract.executionPolicy,
        strategy: 'SIGN_FIRST',
        depositConfirmed: false,
        nextAction: null,
      }).label
    ).toContain('đang chờ xác nhận cọc')
    expect(
      getMobileContractGatePresentation('active', {
        ...baseView.contract.executionPolicy,
        activationReady: true,
      }).label
    ).toContain('đang có hiệu lực')
  })
})

describe('getMobileDepositEscrowPresentation', () => {
  it('is null for missing or legacy (no escrow) deposits', () => {
    expect(getMobileDepositEscrowPresentation(null)).toBeNull()
    expect(getMobileDepositEscrowPresentation(undefined)).toBeNull()
    expect(
      getMobileDepositEscrowPresentation({ status: 'paid', escrow: null })
    ).toBeNull()
  })

  it('shows the held, releasing, released and refunded stages', () => {
    const held = { status: 'HELD' as const }
    expect(
      getMobileDepositEscrowPresentation({ status: 'paid', escrow: held })
    ).toMatchObject({ stage: 'held', label: 'Đang ký quỹ' })
    expect(
      getMobileDepositEscrowPresentation({
        status: 'applied-to-lease-security',
        escrow: {
          ...held,
          settlement: { kind: 'release', state: 'requested' },
        },
      })?.label
    ).toBe('Đang chuyển cho chủ nhà')
    expect(
      getMobileDepositEscrowPresentation({ status: 'released', escrow: held })
        ?.label
    ).toBe('Đã chuyển cho chủ nhà')
    expect(
      getMobileDepositEscrowPresentation({ status: 'refunded', escrow: held })
        ?.label
    ).toBe('Đã hoàn cho khách thuê')
  })

  it('never leaks internal codes or banned terms into visible copy', () => {
    const banned = /ESC_|TX_|[A-Z]{3,}(_[A-Z0-9]+)+|escrow|blockchain|hash/i
    const deposits = [
      { status: 'paid', escrow: { status: 'HELD' as const } },
      {
        status: 'paid',
        escrow: {
          status: 'HELD' as const,
          settlement: { kind: 'release' as const, state: 'failed' as const },
        },
      },
      {
        status: 'paid',
        escrow: {
          status: 'HELD' as const,
          settlement: { kind: 'refund' as const, state: 'requested' as const },
        },
      },
      { status: 'released', escrow: { status: 'HELD' as const } },
      { status: 'refunded', escrow: { status: 'HELD' as const } },
    ]
    for (const deposit of deposits) {
      const view = getMobileDepositEscrowPresentation(deposit)
      expect(view).not.toBeNull()
      expect(`${view?.label} ${view?.guidance}`).not.toMatch(banned)
    }
  })

  it('is null for a legacy (direct-paid) deposit with no escrow', () => {
    expect(
      getMobileDepositEscrowPresentation({ status: 'released', escrow: null })
    ).toBeNull()
    expect(
      getMobileDepositEscrowPresentation({ status: 'refunded' })
    ).toBeNull()
  })
})
