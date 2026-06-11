import { describe, expect, it } from 'vitest'
import { getJourneyProgress, getNextJourneyStep } from '../journey'
import type { JourneyStep } from '../types'

const steps: JourneyStep[] = [
  { id: 'kyc', label: 'KYC', status: 'completed', proofHash: '0xkyc' },
  { id: 'visit', label: 'Xem nhà', status: 'completed', proofHash: '0xvisit' },
  { id: 'deposit', label: 'Đặt cọc', status: 'current' },
  { id: 'contract', label: 'Hợp đồng', status: 'upcoming' },
]

describe('rental journey helpers', () => {
  it('calculates progress from completed milestones', () => {
    expect(getJourneyProgress(steps)).toBe(50)
  })

  it('returns the current actionable milestone', () => {
    expect(getNextJourneyStep(steps)?.id).toBe('deposit')
  })
})
