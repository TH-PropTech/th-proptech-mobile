import { describe, expect, it } from 'vitest'
import type { DepositStatement } from '../api/move-out-api'
import {
  applySuggestion,
  canRecordRefund,
  deductionProblem,
  deductionTotal,
  parseRefundDate,
  parseUnpaidMonths,
  refundPayable,
  refundProblem,
  refundRemaining,
  toDateText,
  toDrafts,
  toInputs,
  toRefundInput,
} from './deduction-statement-state'

const NOW = new Date(2026, 10, 18, 10)

const statement = (over: Partial<DepositStatement> = {}): DepositStatement =>
  ({
    status: 'accepted',
    depositAmount: 10_000_000,
    lines: [],
    refunds: [],
    ...over,
  }) as DepositStatement

describe('deduction lines', () => {
  it('round-trips drafts, trimming the reason and dropping empty evidence', () => {
    const drafts = toDrafts([
      { reason: ' Hỏng cửa ', amount: 500_000, evidenceUrls: ['a.jpg'] },
      { reason: 'Điện', amount: 120_000, source: 'meter-suggestion' },
    ])
    expect(drafts[0]?.amount).toBe('500000')
    expect(toInputs(drafts)).toEqual([
      { reason: 'Hỏng cửa', amount: 500_000, evidenceUrls: ['a.jpg'] },
      { reason: 'Điện', amount: 120_000, source: 'meter-suggestion' },
    ])
  })

  it('totals the amounts and flags an incomplete line or a total above the deposit', () => {
    const ok = [{ reason: 'a', amount: '4000000', evidenceUrls: [] }]
    expect(deductionTotal(ok)).toBe(4_000_000)
    expect(deductionProblem(ok, 10_000_000)).toBeNull()
    expect(
      deductionProblem([{ reason: '', amount: '1', evidenceUrls: [] }], 10)
    ).toBe('incomplete-line')
    expect(
      deductionProblem([{ reason: 'a', amount: '0', evidenceUrls: [] }], 10)
    ).toBe('incomplete-line')
    expect(deductionProblem(ok, 3_000_000)).toBe('exceeds-deposit')
    expect(deductionProblem([], 0)).toBeNull()
  })

  it('replaces older suggestions and keeps the lines the landlord typed', () => {
    const next = applySuggestion(
      [
        { reason: 'tự nhập', amount: '100', evidenceUrls: [] },
        {
          reason: 'cũ',
          amount: '5',
          evidenceUrls: [],
          source: 'meter-suggestion',
        },
      ],
      {
        notes: [],
        lines: [
          {
            kind: 'water',
            reason: 'Nước',
            amount: 90,
            evidenceUrls: ['w.jpg'],
            source: 'meter-suggestion',
          },
        ],
      }
    )
    expect(next.map(line => line.reason)).toEqual(['tự nhập', 'Nước'])
    expect(next[1]?.source).toBe('meter-suggestion')
  })

  it('clamps the unpaid service months to 0..60', () => {
    expect(parseUnpaidMonths('abc')).toBe(0)
    expect(parseUnpaidMonths('-3')).toBe(0)
    expect(parseUnpaidMonths('2.9')).toBe(2)
    expect(parseUnpaidMonths('999')).toBe(60)
  })
})

describe('refund', () => {
  const lines = [
    {
      id: '1',
      reason: 'a',
      amount: 2_000_000,
      evidenceUrls: [],
      tenantResponse: null,
    },
    {
      id: '2',
      reason: 'b',
      amount: 1_000_000,
      evidenceUrls: [],
      tenantResponse: { decision: 'reject' as const, at: 'x' },
    },
  ]

  it('does not deduct the lines the tenant rejected', () => {
    expect(refundPayable(statement({ lines }))).toBe(8_000_000)
  })

  it('subtracts what was already refunded', () => {
    const refunds = [{ amount: 3_000_000 }] as DepositStatement['refunds']
    expect(refundRemaining(statement({ lines, refunds }))).toBe(5_000_000)
  })

  it('lets the landlord record a refund only while money is left and the statement is refundable', () => {
    expect(canRecordRefund(statement())).toBe(true)
    expect(canRecordRefund(statement({ status: 'awaiting-tenant' }))).toBe(
      false
    )
    expect(canRecordRefund(statement({ status: 'closed' }))).toBe(false)
    expect(
      canRecordRefund(
        statement({
          refunds: [{ amount: 10_000_000 }] as DepositStatement['refunds'],
        })
      )
    ).toBe(false)
  })

  it('parses a refund date, rejecting nonsense and the future', () => {
    expect(toDateText(NOW)).toBe('2026-11-18')
    expect(parseRefundDate('2026-11-17', NOW)).toMatch(/^2026-11-17T/)
    expect(parseRefundDate('2026-02-30', NOW)).toBeNull()
    expect(parseRefundDate('18/11/2026', NOW)).toBeNull()
    expect(parseRefundDate('2026-11-19', NOW)).toBeNull()
  })

  it('accepts today before noon as now instead of a future noon', () => {
    const morning = new Date(2026, 10, 18, 9, 0)
    expect(parseRefundDate('2026-11-18', morning)).toBe(morning.toISOString())
    expect(parseRefundDate('2026-11-19', morning)).toBeNull()
  })

  it('validates the refund form and builds the request', () => {
    const draft = {
      amount: '5000000',
      transactionRef: ' FT123 ',
      paidAt: '2026-11-17',
      note: ' ok ',
    }
    expect(refundProblem(draft, 8_000_000, NOW)).toBeNull()
    expect(refundProblem({ ...draft, amount: '0' }, 8_000_000, NOW)).toBe(
      'invalid-amount'
    )
    expect(refundProblem({ ...draft, amount: '9000000' }, 8_000_000, NOW)).toBe(
      'exceeds-remaining'
    )
    expect(
      refundProblem({ ...draft, transactionRef: ' ' }, 8_000_000, NOW)
    ).toBe('missing-ref')
    expect(refundProblem({ ...draft, paidAt: 'x' }, 8_000_000, NOW)).toBe(
      'invalid-date'
    )
    expect(toRefundInput(draft, NOW)).toEqual({
      amount: 5_000_000,
      transactionRef: 'FT123',
      paidAt: expect.stringMatching(/^2026-11-17T/) as string,
      note: 'ok',
    })
  })
})

describe('overstay rent suggestion', () => {
  it('keeps the overstay source through suggestion, drafts and inputs', () => {
    const drafts = applySuggestion([], {
      lines: [
        {
          kind: 'overstay-rent',
          reason: 'Tiền thuê thời gian chậm trả nhà (10 ngày)',
          amount: 2_000_000,
          evidenceUrls: [],
          source: 'overstay-rent-suggestion',
        },
      ],
      notes: [],
    })
    expect(drafts[0]?.source).toBe('overstay-rent-suggestion')
    expect(toInputs(drafts)[0]?.source).toBe('overstay-rent-suggestion')
    expect(
      toDrafts([
        { reason: 'x', amount: 1, source: 'overstay-rent-suggestion' },
      ])[0]?.source
    ).toBe('overstay-rent-suggestion')
  })
})
