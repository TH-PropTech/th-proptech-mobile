import { describe, expect, it } from 'vitest'
import type { DepositStatement, MoveOutHandover } from '../api/move-out-api'
import {
  buildLineResponses,
  canReportReturned,
  getReturnNoticeBanner,
  getReturnNoticeState,
  deriveMoveOutStage,
  getConditionLabel,
  getHandoverStatusLabel,
  getMoveOutStageView,
  getStatementStatusLabel,
  isStatementDisputable,
  summarizeStatement,
  type MoveOutStage,
} from './move-out-state'

const NOW = new Date('2026-10-25T00:00:00Z')
const FUTURE = '2026-10-27T00:00:00Z'
const PAST = '2026-10-20T00:00:00Z'

const handover = (over: Partial<MoveOutHandover> = {}): MoveOutHandover => ({
  _id: 'h1',
  contractId: 'c1',
  revision: 1,
  handedBackAt: PAST,
  meterReadings: { electricity: 10, water: 2 },
  keyCount: 2,
  inventoryItems: [],
  discrepancies: [],
  responseDueAt: FUTURE,
  status: 'recorded',
  handoverHash: 'abc',
  tenantConfirmation: null,
  completedAt: null,
  completionReason: null,
  dispute: null,
  ...over,
})

const statement = (over: Partial<DepositStatement> = {}): DepositStatement => ({
  _id: 's1',
  contractId: 'c1',
  status: 'awaiting-tenant',
  depositAmount: 10_000_000,
  lines: [
    {
      id: 'l1',
      reason: 'Sơn tường',
      amount: 1_000_000,
      evidenceUrls: [],
      tenantResponse: null,
    },
    {
      id: 'l2',
      reason: 'Vệ sinh',
      amount: 500_000,
      evidenceUrls: [],
      tenantResponse: null,
    },
  ],
  refunds: [],
  responseDueAt: FUTURE,
  refundDueAt: null,
  acceptedReason: null,
  closeReason: null,
  dispute: null,
  ...over,
})

describe('deriveMoveOutStage', () => {
  it('is not-started when the server has nothing (empty state)', () => {
    expect(deriveMoveOutStage(null, null, NOW)).toBe('not-started')
  })

  it('walks the tenant journey in order (happy path)', () => {
    const cases: [
      MoveOutHandover | null,
      DepositStatement | null,
      MoveOutStage,
    ][] = [
      [handover(), null, 'confirm-handover'],
      [handover({ status: 'completed' }), null, 'awaiting-statement'],
      [
        handover({ status: 'completed' }),
        statement({ status: 'draft' }),
        'awaiting-statement',
      ],
      [handover({ status: 'completed' }), statement(), 'respond-deductions'],
      [
        handover({ status: 'completed' }),
        statement({ status: 'accepted' }),
        'awaiting-refund',
      ],
      [
        handover({ status: 'completed' }),
        statement({
          status: 'refund-recorded',
          refunds: [
            {
              id: 'r1',
              amount: 1,
              transactionRef: 'x',
              paidAt: PAST,
              recordedAt: PAST,
              tenantAcknowledgedAt: null,
            },
          ],
        }),
        'confirm-refund',
      ],
      [
        handover({ status: 'completed' }),
        statement({ status: 'closed' }),
        'closed',
      ],
    ]
    for (const [h, s, expected] of cases) {
      expect(deriveMoveOutStage(h, s, NOW)).toBe(expected)
    }
  })

  it('does not ask to confirm a refund that was already acknowledged', () => {
    const s = statement({
      status: 'refund-recorded',
      refunds: [
        {
          id: 'r1',
          amount: 1,
          transactionRef: 'x',
          paidAt: PAST,
          recordedAt: PAST,
          tenantAcknowledgedAt: PAST,
        },
      ],
    })
    expect(deriveMoveOutStage(handover({ status: 'completed' }), s, NOW)).toBe(
      'awaiting-refund'
    )
  })

  it('reports expired response windows and keeps dispute available', () => {
    expect(
      deriveMoveOutStage(handover({ responseDueAt: PAST }), null, NOW)
    ).toBe('handover-expired')
    expect(
      deriveMoveOutStage(
        handover({ status: 'completed' }),
        statement({ responseDueAt: PAST }),
        NOW
      )
    ).toBe('respond-expired')
    expect(getMoveOutStageView('handover-expired').canDispute).toBe(true)
    expect(getMoveOutStageView('respond-expired').canDispute).toBe(true)
  })

  it('shows disputed states without dispute buttons and disables dispute for confirm-refund', () => {
    expect(
      deriveMoveOutStage(handover({ status: 'disputed' }), null, NOW)
    ).toBe('handover-disputed')
    expect(
      deriveMoveOutStage(
        handover({ status: 'completed' }),
        statement({ status: 'disputed' }),
        NOW
      )
    ).toBe('statement-disputed')
    expect(getMoveOutStageView('statement-disputed').canDispute).toBe(false)
    expect(getMoveOutStageView('confirm-refund').canDispute).toBe(false)
  })

  it('marks only closed as completed in the journey and not-started as upcoming', () => {
    expect(getMoveOutStageView('closed').journeyStatus).toBe('completed')
    expect(getMoveOutStageView('not-started').journeyStatus).toBe('upcoming')
    expect(getMoveOutStageView('confirm-handover').journeyStatus).toBe(
      'current'
    )
  })
})

describe('isStatementDisputable', () => {
  it('returns true when status is awaiting-tenant and not disputed (including expired)', () => {
    expect(
      isStatementDisputable(
        statement({ status: 'awaiting-tenant', responseDueAt: PAST })
      )
    ).toBe(true)
    expect(
      isStatementDisputable(
        statement({ status: 'awaiting-tenant', responseDueAt: FUTURE })
      )
    ).toBe(true)
  })

  it('returns true when status is accepted and not disputed', () => {
    expect(isStatementDisputable(statement({ status: 'accepted' }))).toBe(true)
  })

  it('returns false when status is disputed or statement has dispute', () => {
    expect(
      isStatementDisputable(
        statement({
          status: 'disputed',
          dispute: { by: 'tenant', note: 'Không đồng ý', at: PAST },
        })
      )
    ).toBe(false)
    expect(
      isStatementDisputable(
        statement({
          status: 'awaiting-tenant',
          dispute: { by: 'tenant', note: 'Không đồng ý', at: PAST },
        })
      )
    ).toBe(false)
  })

  it('returns false when status is refund-recorded even if all refunds are acknowledged', () => {
    const s = statement({
      status: 'refund-recorded',
      refunds: [
        {
          id: 'r1',
          amount: 1,
          transactionRef: 'x',
          paidAt: PAST,
          recordedAt: PAST,
          tenantAcknowledgedAt: PAST,
        },
      ],
    })
    expect(isStatementDisputable(s)).toBe(false)
  })

  it('returns false when status is closed, draft, or null', () => {
    expect(isStatementDisputable(statement({ status: 'closed' }))).toBe(false)
    expect(isStatementDisputable(statement({ status: 'draft' }))).toBe(false)
    expect(isStatementDisputable(null)).toBe(false)
    expect(isStatementDisputable(undefined)).toBe(false)
  })
})

describe('buildLineResponses', () => {
  const lines = statement().lines

  it('builds one response per line', () => {
    const result = buildLineResponses(lines, {
      l1: { decision: 'accept' },
      l2: { decision: 'reject', note: '  Nhà đã sạch  ' },
    })
    expect(result).toEqual({
      ok: true,
      responses: [
        { lineId: 'l1', decision: 'accept' },
        { lineId: 'l2', decision: 'reject', note: 'Nhà đã sạch' },
      ],
    })
  })

  it('rejects a missing decision', () => {
    expect(
      buildLineResponses(lines, { l1: { decision: 'accept' } })
    ).toMatchObject({ ok: false })
  })

  it('requires a note for a rejected line (blank counts as missing)', () => {
    const result = buildLineResponses(lines, {
      l1: { decision: 'accept' },
      l2: { decision: 'reject', note: '   ' },
    })
    expect(result).toMatchObject({
      ok: false,
      error: expect.stringContaining('lý do'),
    })
  })

  it('accepts an empty statement (no lines)', () => {
    expect(buildLineResponses([], {})).toEqual({ ok: true, responses: [] })
  })
})

describe('summarizeStatement', () => {
  it('totals deductions, payable and refunded amounts', () => {
    const s = statement({
      refunds: [
        {
          id: 'r1',
          amount: 2_000_000,
          transactionRef: 'x',
          paidAt: PAST,
          recordedAt: PAST,
          tenantAcknowledgedAt: null,
        },
      ],
    })
    expect(summarizeStatement(s)).toEqual({
      totalDeduction: 1_500_000,
      payable: 8_500_000,
      refunded: 2_000_000,
    })
  })

  it('never goes below zero when deductions exceed the deposit', () => {
    expect(summarizeStatement(statement({ depositAmount: 100 })).payable).toBe(
      0
    )
  })
})

describe('labels never leak raw codes', () => {
  it('maps known statuses and falls back for unknown ones', () => {
    expect(getHandoverStatusLabel('recorded')).toBe('Chờ khách thuê xác nhận')
    expect(getStatementStatusLabel('awaiting-tenant')).toBe(
      'Chờ khách thuê phản hồi'
    )
    expect(getHandoverStatusLabel('SOME_NEW_STATE')).toBe('Đang cập nhật')
    expect(getStatementStatusLabel('SOME_NEW_STATE')).toBe('Đang cập nhật')
    expect(getConditionLabel('damaged')).toBe('Hư hỏng')
    expect(getConditionLabel(null)).toBe('Chưa ghi nhận')
  })

  it('has no Escrow wording or internal codes in any stage text', () => {
    const stages: MoveOutStage[] = [
      'not-started',
      'confirm-handover',
      'handover-expired',
      'handover-disputed',
      'awaiting-statement',
      'respond-deductions',
      'respond-expired',
      'statement-disputed',
      'awaiting-refund',
      'confirm-refund',
      'closed',
    ]
    const text = stages
      .map(s => {
        const v = getMoveOutStageView(s)
        return `${v.label} ${v.description}`
      })
      .join(' ')
    expect(text).not.toMatch(/escrow|ký quỹ/i)
    expect(text).not.toMatch(/[A-Z]{3,}(_[A-Z0-9]+){2,}/)
  })
})

describe('getReturnNoticeState', () => {
  // 12/03/2030 10:00 giờ Việt Nam.
  const NOW = new Date('2030-03-12T03:00:00.000Z')
  const TERMINATED = {
    contractStatus: 'terminated',
    terminationRequestId: 'req-1',
    hasHandover: false,
  }

  it('flags an overdue return only after the effective date', () => {
    expect(
      getReturnNoticeState(
        { ...TERMINATED, terminationEffectiveAt: '2030-03-10T17:00:00.000Z' },
        NOW
      )
    ).toBe('return-overdue')
    expect(
      getReturnNoticeState(
        { ...TERMINATED, terminationEffectiveAt: '2030-03-11T17:00:00.000Z' },
        NOW
      )
    ).toBeNull()
  })

  it('tracks the landlord record deadline after the tenant reported', () => {
    const returnNotice = { recordDueAt: '2030-03-14T03:00:00.000Z' }
    expect(getReturnNoticeState({ ...TERMINATED, returnNotice }, NOW)).toBe(
      'awaiting-record'
    )
    expect(
      getReturnNoticeState(
        { ...TERMINATED, returnNotice },
        new Date('2030-03-15T00:00:00.000Z')
      )
    ).toBe('record-overdue')
  })

  it('shows nothing once a handover exists', () => {
    expect(
      getReturnNoticeState(
        {
          ...TERMINATED,
          hasHandover: true,
          terminationEffectiveAt: '2030-03-01T00:00:00.000Z',
        },
        NOW
      )
    ).toBeNull()
  })

  it('lets the tenant report only before a notice or handover exists', () => {
    expect(canReportReturned(TERMINATED)).toBe(true)
    expect(
      canReportReturned({
        contractStatus: 'active',
        terminationRequestId: null,
        hasHandover: false,
      })
    ).toBe(false)
    expect(
      canReportReturned({
        ...TERMINATED,
        returnNotice: { recordDueAt: '2030-03-14T03:00:00.000Z' },
      })
    ).toBe(false)
  })

  it('explains late rent in the overdue banner', () => {
    expect(
      getReturnNoticeBanner('return-overdue', 'tenant', {
        effectiveAt: '2030-03-01T00:00:00.000Z',
      }).message
    ).toMatch(/tiền thuê cho thời gian chậm trả nhà/)
  })
})
