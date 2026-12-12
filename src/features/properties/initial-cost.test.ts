import { describe, expect, it } from 'vitest'
import type { RentalPackage } from '@/domain/types'
import {
  buildEstimatedCost,
  buildPackageCost,
  listingPriceToVnd,
  resolveInitialCost,
} from './initial-cost'

const base = {
  packageId: 'p1',
  version: 1,
  durationMonths: 12,
  monthlyRent: 13_000_000,
  depositPolicy: { type: 'MONTHS_OF_RENT', months: 2 },
  resolvedDepositAmount: 26_000_000,
  status: 'active',
} as RentalPackage

describe('initial cost', () => {
  it('splits holding and security deposit with prepaid rent', () => {
    const cost = buildPackageCost({
      ...base,
      resolvedHoldingDepositAmount: 5_000_000,
      resolvedSecurityTopUpAmount: 21_000_000,
      resolvedPrepaidRentAmount: 13_000_000,
    })
    expect(cost.segments.map(s => s.amount)).toEqual([
      5_000_000, 21_000_000, 13_000_000,
    ])
    expect(cost.total).toBe(39_000_000)
    expect(cost.estimated).toBe(false)
  })

  it('has no prepaid rent when package prepaid amount is 0', () => {
    const cost = buildPackageCost({
      ...base,
      resolvedHoldingDepositAmount: 5_000_000,
      resolvedSecurityTopUpAmount: 21_000_000,
      resolvedPrepaidRentAmount: 0,
    })
    expect(cost.segments.some(s => s.key === 'prepaid')).toBe(false)
    expect(cost.total).toBe(26_000_000)
  })

  it('falls back to single deposit and first-cycle rent for legacy packages', () => {
    const cost = buildPackageCost(base)
    expect(cost.segments.map(s => s.key)).toEqual(['deposit', 'prepaid'])
    expect(cost.total).toBe(39_000_000)
  })

  it('estimates from listing price in VND (price in millions)', () => {
    expect(listingPriceToVnd(13)).toBe(13_000_000)
    const cost = buildEstimatedCost(listingPriceToVnd(13))
    expect(cost.total).toBe(39_000_000)
    expect(cost.estimated).toBe(true)
  })

  it('returns null without package and without valid price', () => {
    expect(resolveInitialCost({ priceMonthly: 0 }, null)).toBeNull()
  })

  it('uses estimate when no package but price exists', () => {
    expect(resolveInitialCost({ priceMonthly: 13 }, null)?.estimated).toBe(true)
  })
})
