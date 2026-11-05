import { describe, expect, it } from 'vitest'
import {
  choosePrepaidRent,
  clampMoveOutDays,
  ensureRentalPackagesFallback,
  findPackage,
  firstPackageError,
  getPackageProblems,
  resolvePrepaidMonths,
  setDepositType,
  setDepositValue,
  setPrepaidMonths,
  toApiPackages,
  toggleAllowedCycle,
  togglePackage,
  toggleSettlementPolicy,
  type RentalPackageDraft,
} from './rental-packages'
import { buildListingPayload } from './build-listing-payload'

function pkg12(over: Partial<RentalPackageDraft> = {}): RentalPackageDraft {
  return {
    packageId: 'pkg-12m',
    version: 1,
    durationMonths: 12,
    monthlyRent: 10_000_000,
    depositPolicy: { type: 'MONTHS_OF_RENT', months: 1 },
    status: 'active',
    ...over,
  }
}

describe('togglePackage', () => {
  it('creates a package priced from the listing rent with a 1-month deposit', () => {
    const next = togglePackage([], 6, true, 15_000_000)

    expect(next).toEqual([
      expect.objectContaining({
        packageId: 'pkg-6m',
        durationMonths: 6,
        monthlyRent: 15_000_000,
        depositPolicy: { type: 'MONTHS_OF_RENT', months: 1 },
        status: 'active',
      }),
    ])
  })

  it('falls back to 10 million when the listing has no rent yet', () => {
    expect(togglePackage([], 12, true, 0)[0]?.monthlyRent).toBe(10_000_000)
  })

  it('reactivates an inactive package instead of duplicating it', () => {
    const next = togglePackage([pkg12({ status: 'inactive' })], 12, true, 1)

    expect(next).toHaveLength(1)
    expect(next[0]?.status).toBe('active')
  })

  it('removes the package when turned off', () => {
    expect(togglePackage([pkg12()], 12, false, 1)).toEqual([])
    expect(findPackage([pkg12()], 12)).toBeDefined()
    expect(findPackage([pkg12({ status: 'inactive' })], 12)).toBeUndefined()
  })
})

describe('deposit', () => {
  it('switching to a fixed deposit starts from the monthly rent in VND', () => {
    const next = setDepositType([pkg12()], 12, 'FIXED_AMOUNT')

    expect(next[0]?.depositPolicy).toEqual({
      type: 'FIXED_AMOUNT',
      amount: 10_000_000,
    })
  })

  it('stores months or VND depending on the policy type', () => {
    expect(setDepositValue([pkg12()], 12, 2.4)[0]?.depositPolicy).toEqual({
      type: 'MONTHS_OF_RENT',
      months: 2,
    })
    const fixed = setDepositType([pkg12()], 12, 'FIXED_AMOUNT')
    expect(setDepositValue(fixed, 12, 25_000_000)[0]?.depositPolicy).toEqual({
      type: 'FIXED_AMOUNT',
      amount: 25_000_000,
    })
  })

  it('stops a deposit above 12 months and an impossible rent', () => {
    const tooMuch = pkg12({
      depositPolicy: { type: 'FIXED_AMOUNT', amount: 130_000_000 },
    })
    expect(getPackageProblems(tooMuch).deposit).toContain('tối đa 12 tháng')
    expect(getPackageProblems(pkg12()).deposit).toBeNull()
    expect(
      getPackageProblems(pkg12({ monthlyRent: 2_000_000_000 })).rent
    ).toContain('Giá thuê tối đa')
    expect(getPackageProblems(pkg12({ monthlyRent: 0 })).rent).toBe(
      'Giá thuê gói phải lớn hơn 0'
    )
  })
})

describe('prepaid rent', () => {
  it('DEFAULT clears the policy, NONE and FULL set it', () => {
    const none = choosePrepaidRent([pkg12()], 12, 'NONE')
    expect(none[0]?.prepaidRent).toEqual({ type: 'NONE' })
    expect(choosePrepaidRent(none, 12, 'FULL')[0]?.prepaidRent).toEqual({
      type: 'FULL',
    })
    expect(choosePrepaidRent(none, 12, 'DEFAULT')[0]?.prepaidRent).toBe(
      undefined
    )
  })

  it('MONTHS starts at 2 and is capped at duration - 1', () => {
    const three = togglePackage([], 3, true, 1)
    expect(choosePrepaidRent(three, 3, 'MONTHS')[0]?.prepaidRent).toEqual({
      type: 'MONTHS',
      months: 2,
    })
    expect(setPrepaidMonths(three, 3, 9)[0]?.prepaidRent).toEqual({
      type: 'MONTHS',
      months: 2,
    })
    expect(setPrepaidMonths([pkg12()], 12, 0)[0]?.prepaidRent).toEqual({
      type: 'MONTHS',
      months: 1,
    })
  })

  it('resolves months like the contract does', () => {
    expect(resolvePrepaidMonths(undefined, 12)).toBeNull()
    expect(resolvePrepaidMonths({ type: 'NONE' }, 12)).toBe(0)
    expect(resolvePrepaidMonths({ type: 'FULL' }, 6)).toBe(6)
    expect(resolvePrepaidMonths({ type: 'MONTHS', months: 30 }, 12)).toBe(12)
  })
})

describe('settlement policy', () => {
  it('turns on with the web defaults and off again', () => {
    const on = toggleSettlementPolicy([pkg12()], 12, true)
    expect(on[0]?.settlementPolicy).toEqual({
      holdingDeposit: { type: 'PERCENT_OF_SECURITY', percent: 30 },
      allowedPaymentCycles: [1, 3, 6],
      defaultPaymentCycle: 1,
      firstPaymentDueOffsetDays: 3,
    })
    expect(
      toggleSettlementPolicy(on, 12, false)[0]?.settlementPolicy
    ).toBeUndefined()
  })

  it('always keeps one cycle and keeps the default inside the allowed list', () => {
    const policy = toggleSettlementPolicy([pkg12()], 12, true)[0]
      ?.settlementPolicy
    if (!policy) throw new Error('policy missing')

    const noThree = toggleAllowedCycle(
      { ...policy, defaultPaymentCycle: 3 },
      3,
      false
    )
    expect(noThree.allowedPaymentCycles).toEqual([1, 6])
    expect(noThree.defaultPaymentCycle).toBe(1)

    const justOne = toggleAllowedCycle(
      { ...policy, allowedPaymentCycles: [6], defaultPaymentCycle: 6 },
      6,
      false
    )
    expect(justOne.allowedPaymentCycles).toEqual([1])
    expect(justOne.defaultPaymentCycle).toBe(1)
  })
})

describe('move-out days and lease terms', () => {
  it('clamps response days to 1..15 and defaults a blank to 1', () => {
    expect(clampMoveOutDays(3)).toBe(3)
    expect(clampMoveOutDays(99)).toBe(15)
    expect(clampMoveOutDays(-4)).toBe(1)
    expect(clampMoveOutDays(Number.NaN)).toBe(1)
  })

  it('reports the first problem of an active package only', () => {
    expect(firstPackageError([pkg12()])).toBeNull()
    expect(
      firstPackageError([pkg12({ status: 'inactive', monthlyRent: 0 })])
    ).toBeNull()
    expect(firstPackageError([pkg12({ paymentDay: 40 })])).toBe(
      'Gói 12 tháng: Ngày thanh toán từ 1 đến 31'
    )
    expect(firstPackageError([pkg12({ terminationNoticeDays: 10 })])).toContain(
      '30 đến 365'
    )
    expect(firstPackageError([pkg12({ latePenaltyRate: 25 })])).toContain(
      '0 đến 20'
    )
  })
})

describe('payload', () => {
  it('creates the default 12-month package when none is active', () => {
    expect(ensureRentalPackagesFallback(12_000_000, [])).toEqual([
      expect.objectContaining({
        packageId: 'pkg-default-12m',
        monthlyRent: 12_000_000,
        depositPolicy: { type: 'MONTHS_OF_RENT', months: 1 },
      }),
    ])
    const keep = [pkg12()]
    expect(ensureRentalPackagesFallback(1, keep)).toBe(keep)
  })

  it('strips computed fields the backend would reject', () => {
    const dirty = {
      ...pkg12(),
      resolvedDepositAmount: 1,
      resolvedHoldingDepositAmount: 1,
      resolvedSecurityTopUpAmount: 1,
      resolvedPrepaidRentMonths: 1,
      resolvedPrepaidRentAmount: 1,
    } as RentalPackageDraft
    const [clean] = toApiPackages([dirty])

    expect(Object.keys(clean ?? {}).some(k => k.startsWith('resolved'))).toBe(
      false
    )
  })

  it('puts packages and a trimmed ownership certificate into the payload', () => {
    const form = {
      city: 'TP.HCM',
      district: '',
      ward: 'Long Thạnh Mỹ',
      street: 'Nguyễn Xiển',
      address: '',
      location: '',
      priceMonthly: '12000000',
      area: '65',
      bedrooms: '2',
      bathrooms: '2',
      ownershipCertificate: '  CS 12345  ',
      rentalPackages: [pkg12({ monthlyRent: 11_000_000 })],
    }
    const payload = buildListingPayload(form, [])

    expect(payload.ownershipCertificate).toBe('CS 12345')
    expect(payload.rentalPackages).toEqual([
      expect.objectContaining({ durationMonths: 12, monthlyRent: 11_000_000 }),
    ])
  })

  it('omits an empty ownership certificate and still sends a default package', () => {
    const payload = buildListingPayload(
      {
        city: 'a',
        district: '',
        ward: 'b',
        street: 'c',
        address: '',
        location: '',
        priceMonthly: '9000000',
        area: '1',
        bedrooms: '1',
        bathrooms: '1',
        ownershipCertificate: '   ',
      },
      []
    )

    expect(payload).not.toHaveProperty('ownershipCertificate')
    expect(payload.rentalPackages[0]).toMatchObject({
      packageId: 'pkg-default-12m',
      monthlyRent: 9_000_000,
    })
  })
})
