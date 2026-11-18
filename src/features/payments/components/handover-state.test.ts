import { describe, expect, it } from 'vitest'
import {
  canConfirmHandover,
  canReportHandoverDiscrepancy,
  getHandoverCompletionLabel,
  hasOpenDiscrepancy,
  type HandoverCardModel,
} from './handover-state'

const recorded = (
  over: Partial<HandoverCardModel> = {}
): HandoverCardModel => ({
  revision: 2,
  handoverHash: 'h',
  ...over,
})

describe('handover rules', () => {
  it('lets the tenant confirm or report only before confirming and without an open discrepancy', () => {
    expect(canConfirmHandover('tenant', recorded())).toBe(true)
    expect(canReportHandoverDiscrepancy('tenant', recorded())).toBe(true)
    const open = recorded({
      discrepancies: [{ revision: 2, note: 'x', at: '2030-01-01' }],
    })
    expect(hasOpenDiscrepancy(open)).toBe(true)
    expect(canConfirmHandover('tenant', open)).toBe(false)
    const old = recorded({
      discrepancies: [{ revision: 1, note: 'x', at: '2030-01-01' }],
    })
    expect(canConfirmHandover('tenant', old)).toBe(true)
    expect(
      canConfirmHandover(
        'tenant',
        recorded({ tenantConfirmation: { at: 'a' } })
      )
    ).toBe(false)
    expect(canConfirmHandover('tenant', recorded({ completedAt: 'a' }))).toBe(
      false
    )
  })

  it('lets the landlord confirm only when not already confirmed, and never report', () => {
    expect(canConfirmHandover('landlord', recorded())).toBe(true)
    expect(
      canConfirmHandover(
        'landlord',
        recorded({ landlordConfirmation: { at: 'a' } })
      )
    ).toBe(false)
    expect(canReportHandoverDiscrepancy('landlord', recorded())).toBe(false)
    expect(canConfirmHandover('landlord', null)).toBe(false)
  })

  it('labels the completion reason like the web', () => {
    expect(getHandoverCompletionLabel(null)).toBe(
      'Hai bên đã xác nhận biên bản.'
    )
    expect(getHandoverCompletionLabel('tenant-no-response')).toContain(
      'Điều 9.1'
    )
    expect(getHandoverCompletionLabel('weird')).toBe('Biên bản đã hoàn tất.')
  })
})
