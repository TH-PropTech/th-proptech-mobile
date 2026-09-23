import { describe, expect, it } from 'vitest'
import { getRentalApplicationSheetMode } from './rental-application-sheet-state'

describe('getRentalApplicationSheetMode', () => {
  it('keeps the sheet blocked when the latest availability is unavailable', () => {
    expect(
      getRentalApplicationSheetMode({ enabled: true, eligible: false }, 1)
    ).toBe('blocked')
  })

  it('opens the new-package flow only when an active selectable package exists', () => {
    expect(
      getRentalApplicationSheetMode({ enabled: true, eligible: true }, 4)
    ).toBe('ready')
    expect(
      getRentalApplicationSheetMode({ enabled: true, eligible: true }, 0)
    ).toBe('blocked')
  })
})
