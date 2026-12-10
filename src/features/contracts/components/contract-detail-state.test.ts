import { describe, expect, it } from 'vitest'
import {
  buildProgressSteps,
  describeAmendment,
  describeDocument,
  resolveDepositAgreementId,
  resolveNextAction,
  summarizeParty,
} from './contract-detail-state'

describe('buildProgressSteps', () => {
  it('follows the server flow order and maps skipped stages to upcoming', () => {
    const steps = buildProgressSteps({
      status: 'awaiting-signature',
      flow: {
        stages: [
          { key: 'document', status: 'done' },
          { key: 'signing', status: 'active' },
          { key: 'deposit', status: 'skipped' },
          { key: 'unknown-stage', status: 'done' },
        ],
      },
    })

    expect(steps.map(step => [step.key, step.state])).toEqual([
      ['document', 'done'],
      ['signing', 'active'],
      ['deposit', 'upcoming'],
    ])
  })

  it('derives deposit-first steps from the status when no flow is sent', () => {
    const steps = buildProgressSteps({
      status: 'deposit-pending',
      strategy: 'DEPOSIT_FIRST',
    })

    expect(steps.map(step => step.key)).toEqual([
      'document',
      'deposit',
      'signing',
      'ledger',
    ])
    expect(steps.find(step => step.key === 'deposit')?.state).toBe('active')
    expect(steps.find(step => step.key === 'document')?.state).toBe('done')
  })

  it('does not mark the deposit done while a sign-first contract awaits signatures', () => {
    const steps = buildProgressSteps({
      status: 'awaiting-signature',
      strategy: 'SIGN_FIRST',
    })

    expect(steps.find(step => step.key === 'deposit')?.state).toBe('upcoming')
    expect(steps.find(step => step.key === 'signing')?.state).toBe('active')
  })

  it('puts signing before the deposit for sign-first contracts', () => {
    const steps = buildProgressSteps({
      status: 'fully-signed-pending-deposit',
      strategy: 'SIGN_FIRST',
      signedByBoth: true,
    })

    expect(steps.map(step => step.key)).toEqual([
      'document',
      'signing',
      'deposit',
      'ledger',
    ])
    expect(steps.find(step => step.key === 'signing')?.state).toBe('done')
    expect(steps.find(step => step.key === 'deposit')?.state).toBe('active')
  })

  it('marks the ledger stage blocked when the contract was terminated', () => {
    const steps = buildProgressSteps({ status: 'terminated' })
    expect(steps.find(step => step.key === 'ledger')?.state).toBe('blocked')
  })
})

describe('resolveNextAction', () => {
  it('returns nothing without a server flow', () => {
    expect(resolveNextAction(null)).toBeNull()
  })

  it('does not treat the always-on ledger check as a to-do once all steps are done', () => {
    expect(
      resolveNextAction({
        activeStage: 'completed',
        nextActions: [{ action: 'VERIFY_LEDGER', enabled: true }],
      })
    ).toEqual({
      tone: 'done',
      title: 'Hợp đồng đã hoàn tất các bước',
      detail: 'Không còn việc nào cần bạn thực hiện.',
    })
  })

  it('shows the first enabled action as the thing to do now', () => {
    const view = resolveNextAction({
      nextActions: [
        {
          action: 'PAY_DEPOSIT',
          enabled: false,
          reasonCode: 'DEPOSIT_NOT_READY',
        },
        { action: 'SIGN_SMARTCA', enabled: true },
      ],
    })
    expect(view).toEqual({
      tone: 'action',
      title: 'Ký số VNPT SmartCA',
      detail: 'Đây là việc bạn cần làm tiếp theo cho hợp đồng này.',
    })
  })

  it('explains a blocked action with a readable reason', () => {
    const view = resolveNextAction({
      nextActions: [
        {
          action: 'SIGN_SMARTCA',
          enabled: false,
          reasonCode: 'KYC_NOT_VERIFIED',
        },
      ],
    })
    expect(view?.tone).toBe('waiting')
    expect(view?.detail).toBe('Tài khoản chưa hoàn tất định danh eKYC.')
  })

  it('says a cancelled contract was cancelled, never "completed"', () => {
    expect(
      resolveNextAction(
        { activeStage: 'completed', nextActions: [] },
        'cancelled'
      )
    ).toEqual({
      tone: 'done',
      title: 'Hợp đồng đã được hủy',
      detail: 'Không còn việc nào cần làm. Căn hộ đã được mở lại cho thuê.',
    })
  })

  it('reports completion and the idle state', () => {
    expect(
      resolveNextAction({ activeStage: 'completed', nextActions: [] })?.tone
    ).toBe('done')
    expect(resolveNextAction({ nextActions: [] })?.tone).toBe('waiting')
  })
})

describe('summarizeParty', () => {
  it('describes a party that signed with SmartCA and shortens the certificate', () => {
    expect(
      summarizeParty({
        id: 'u1',
        name: 'A',
        role: 'tenant',
        hasSigned: true,
        provider: 'smartca',
        certificateSerial: '540110010123456789',
      })
    ).toEqual({
      roleLabel: 'Khách thuê',
      signed: true,
      signStatus: 'Đã ký',
      method: 'VNPT SmartCA',
      certificate: '540110…6789',
    })
  })

  it('shows the pending approval and rejection states for unsigned parties', () => {
    const base = {
      id: 'u2',
      name: 'B',
      role: 'landlord' as const,
      hasSigned: false,
    }
    expect(
      summarizeParty({ ...base, providerStatus: 'pending' }).signStatus
    ).toBe('Chờ duyệt trên app SmartCA')
    expect(
      summarizeParty({ ...base, providerStatus: 'rejected' }).signStatus
    ).toBe('Đã từ chối ký')
    expect(summarizeParty(base)).toMatchObject({
      roleLabel: 'Chủ nhà',
      signStatus: 'Chưa ký',
      method: null,
    })
  })
})

describe('describeDocument', () => {
  it('labels a locked, valid document and shortens its hash', () => {
    const view = describeDocument({
      mode: 'locked',
      revision: 3,
      lockedAt: '2026-01-01T00:00:00.000Z',
      lockedHash: 'abcdef1234567890abcdef1234567890',
      templateVersion: 'v1',
      integrity: 'valid',
    })
    expect(view.modeLabel).toBe('Đã khóa · bản 3')
    expect(view.integrity).toEqual({
      label: 'Toàn vẹn, khớp bản đã khóa',
      ok: true,
    })
    expect(view.hash).toBe('abcdef12…567890')
  })

  it('flags a hash mismatch and handles drafts without a hash', () => {
    const view = describeDocument({
      mode: 'draft',
      revision: 1,
      lockedAt: null,
      lockedHash: null,
      templateVersion: null,
      integrity: 'mismatch',
    })
    expect(view.modeLabel).toBe('Bản nháp · bản 1')
    expect(view.integrity.ok).toBe(false)
    expect(view.hash).toBeNull()
  })
})

describe('describeAmendment', () => {
  it('combines the status and signing progress', () => {
    expect(
      describeAmendment({
        id: 'a1',
        sequence: 2,
        status: 'pending-signature',
        effectiveFrom: '2026-02-01T00:00:00.000Z',
        tenantSigned: true,
        landlordSigned: false,
      })
    ).toEqual({
      title: 'Phụ lục #2',
      status: 'Chờ hai bên ký',
      signing: 'Khách thuê đã ký, chờ chủ nhà',
    })
  })

  it('falls back to the raw status for unknown values', () => {
    expect(
      describeAmendment({
        id: 'a2',
        sequence: 1,
        status: 'weird',
        effectiveFrom: '',
        tenantSigned: true,
        landlordSigned: true,
      })
    ).toMatchObject({ status: 'weird', signing: 'Hai bên đã ký' })
  })
})

describe('resolveDepositAgreementId', () => {
  it('prefers the view, then the contract, so the deposit card can load', () => {
    expect(
      resolveDepositAgreementId(
        { deposit: { agreementId: 'view-id' } },
        {
          depositAgreementId: 'contract-id',
        }
      )
    ).toBe('view-id')
    expect(
      resolveDepositAgreementId(
        { deposit: null },
        {
          depositAgreementId: 'contract-id',
        }
      )
    ).toBe('contract-id')
    expect(
      resolveDepositAgreementId(null, {
        depositDetails: { id: 'legacy-id', status: 'x' },
      })
    ).toBe('legacy-id')
  })

  it('returns null when the contract has no deposit', () => {
    expect(resolveDepositAgreementId(null, null)).toBeNull()
    expect(resolveDepositAgreementId({ deposit: null }, {})).toBeNull()
  })
})
