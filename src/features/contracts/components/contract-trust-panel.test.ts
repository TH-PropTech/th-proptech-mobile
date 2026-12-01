import { describe, expect, it } from 'vitest'
import type { MobileContractView } from '../api/contracts-api'
import {
  canMobileSignerStartSigning,
  getMobileContractGatePresentation,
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
      /giao dịch ký mới/i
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

  it('does not ask a cancelled contract to finish signing or paying', () => {
    const gate = getMobileContractGatePresentation('cancelled', {
      ...baseView.contract.executionPolicy,
      strategy: 'SIGN_FIRST',
      depositConfirmed: false,
      nextAction: 'Ký hợp đồng',
    })
    expect(gate.label).toBe('Hợp đồng đã hủy')
    expect(gate.guidance).toContain('không còn hiệu lực')
    expect(gate.label).not.toContain('chờ')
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
