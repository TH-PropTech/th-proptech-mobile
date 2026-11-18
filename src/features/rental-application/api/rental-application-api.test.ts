import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  createRentalApplicationMobile,
  getAcceptedTermsFields,
  getLegacyRentalPackages,
  getDefaultRentalExecutionPolicy,
  getFeeFields,
  getMobileRentalApplicationContextMessage,
  getRentalApplicationContextMobile,
  getRentalExecutionPolicies,
  getRentalExecutionStrategyLabel,
  getRentalPackageDurationLabel,
  getSelectableRentalPackages,
  getTenantServiceFee,
  isCurrentRentalExecutionPolicySelection,
  isCurrentRentalPackageSelection,
} from './rental-application-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: { post: vi.fn(), get: vi.fn() },
}))

describe('mobile rental application API', () => {
  beforeEach(() => vi.clearAllMocks())

  it('preserves the package snapshot reference in the application request', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ _id: 'application-1' })

    await createRentalApplicationMobile({
      apartmentId: 'apartment-1',
      packageId: 'pkg-12',
      packageVersion: 3,
      occupants: 2,
      moveInDate: '2030-01-01',
      occupation: 'Engineer',
      hasPets: false,
      disclosureVersion: 'rental-review-v1',
      acknowledgedDisclosureIds: [
        'listing-terms',
        'pre-contract-request',
        'future-payment-and-signing',
      ],
    })

    expect(apiClient.post).toHaveBeenCalledWith('/rental-applications', {
      apartmentId: 'apartment-1',
      packageId: 'pkg-12',
      packageVersion: 3,
      occupants: 2,
      moveInDate: '2030-01-01',
      occupation: 'Engineer',
      hasPets: false,
      disclosureVersion: 'rental-review-v1',
      acknowledgedDisclosureIds: [
        'listing-terms',
        'pre-contract-request',
        'future-payment-and-signing',
      ],
    })
  })

  it('builds accepted terms fields from the context terms reference', () => {
    expect(
      getAcceptedTermsFields({
        terms: { key: 'rental', version: 3, hash: 'abc', url: '/terms' },
      })
    ).toEqual({ acceptedTermsVersion: 3, acceptedTermsHash: 'abc' })
    expect(getAcceptedTermsFields({ terms: null })).toEqual({})
    expect(getAcceptedTermsFields({})).toEqual({})
  })

  it('sends accepted terms version and hash to the backend', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ _id: 'application-1' })

    await createRentalApplicationMobile({
      apartmentId: 'apartment-1',
      packageId: 'pkg-12',
      packageVersion: 3,
      occupants: 2,
      moveInDate: '2030-01-01',
      occupation: 'Engineer',
      hasPets: false,
      disclosureVersion: 'rental-review-v1',
      acknowledgedDisclosureIds: [],
      acceptedTermsVersion: 3,
      acceptedTermsHash: 'abc',
    })

    expect(apiClient.post).toHaveBeenCalledWith(
      '/rental-applications',
      expect.objectContaining({
        acceptedTermsVersion: 3,
        acceptedTermsHash: 'abc',
      })
    )
  })

  it('loads server-owned context before opening the review sheet', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ enabled: true })
    await getRentalApplicationContextMobile('apartment-1')
    expect(apiClient.get).toHaveBeenCalledWith(
      '/rental-applications/context/apartment-1'
    )
  })

  it('allows only active 3, 6, 12, and 24 month packages for new applications', () => {
    const packages = [3, 6, 12, 24, 1, 9].map((durationMonths, index) => ({
      packageId: `pkg-${durationMonths}`,
      version: 1,
      durationMonths,
      monthlyRent: 10_000_000,
      depositPolicy: { type: 'MONTHS_OF_RENT' as const, months: 2 },
      resolvedDepositAmount: 20_000_000,
      status: index === 5 ? ('inactive' as const) : ('active' as const),
      currency: 'VND' as const,
    }))

    expect(
      getSelectableRentalPackages(packages).map(item => item.durationMonths)
    ).toEqual([3, 6, 12, 24])
    expect(
      getLegacyRentalPackages(packages).map(item => item.durationMonths)
    ).toEqual([1])
  })

  it('rejects stale or unavailable package selections before submission', () => {
    const context = {
      enabled: true,
      eligible: true,
      reasonCode: null,
      listing: {
        id: 'apartment-1',
        title: 'Apartment',
        address: 'Address',
        area: 60,
        status: 'available',
        landlordDisplayName: null,
      },
      pricingRevision: 2,
      packages: [
        {
          packageId: 'pkg-12',
          version: 4,
          durationMonths: 12,
          monthlyRent: 10_000_000,
          depositPolicy: { type: 'MONTHS_OF_RENT' as const, months: 2 },
          resolvedDepositAmount: 20_000_000,
          status: 'active' as const,
          currency: 'VND' as const,
        },
      ],
      disclosure: { version: 'v1', hash: 'hash', items: [] },
    }

    expect(isCurrentRentalPackageSelection(context, 'pkg-12', 3)).toBe(false)
    expect(
      isCurrentRentalPackageSelection(
        { ...context, eligible: false },
        'pkg-12',
        4
      )
    ).toBe(false)
    expect(
      getMobileRentalApplicationContextMessage(
        { enabled: true, eligible: false },
        1,
        0
      )
    ).toContain('chưa đủ điều kiện')
  })

  it('labels legacy one-month snapshots as read-only', () => {
    expect(getRentalPackageDurationLabel(1)).toBe(
      '1 tháng · gói legacy (chỉ đọc)'
    )
    expect(getRentalPackageDurationLabel(24)).toBe('24 tháng')
  })

  it('supports one or two published execution policies and rejects stale policy references', () => {
    const depositFirst = {
      policyId: 'deposit-first',
      version: 2,
      strategy: 'DEPOSIT_FIRST' as const,
      contentHash: 'deposit-hash',
    }
    const signFirst = {
      policyId: 'sign-first',
      version: 1,
      strategy: 'SIGN_FIRST' as const,
      contentHash: 'sign-hash',
    }
    const packageItem = {
      packageId: 'pkg-12',
      version: 4,
      durationMonths: 12,
      monthlyRent: 10_000_000,
      depositPolicy: { type: 'MONTHS_OF_RENT' as const, months: 2 },
      resolvedDepositAmount: 20_000_000,
      status: 'active' as const,
      currency: 'VND' as const,
      allowedExecutionPolicies: [depositFirst, signFirst],
    }

    expect(getRentalExecutionPolicies(packageItem)).toEqual([
      depositFirst,
      signFirst,
    ])
    expect(getDefaultRentalExecutionPolicy(packageItem)).toBeNull()
    expect(
      isCurrentRentalExecutionPolicySelection(packageItem, depositFirst)
    ).toBe(true)
    expect(
      isCurrentRentalExecutionPolicySelection(packageItem, {
        ...depositFirst,
        contentHash: 'stale-hash',
      })
    ).toBe(false)
    expect(getRentalExecutionStrategyLabel('SIGN_FIRST')).toBe(
      'Ký trước, cọc sau'
    )
  })
})

describe('platform fee fields', () => {
  const snapshot = {
    scheduleId: 'platform-fee-default',
    version: 1,
    contentHash: 'hash-1',
    quote: [
      {
        feeKind: 'TENANT_SERVICE',
        payerRole: 'tenant' as const,
        amountBeforeVat: 100000,
        vatAmount: 10000,
        amount: 110000,
      },
    ],
  }

  it('reads the tenant service fee, or null when there is none', () => {
    expect(getTenantServiceFee({ feeSnapshot: snapshot })).toBe(110000)
    expect(getTenantServiceFee({})).toBeNull()
    expect(
      getTenantServiceFee({
        feeSnapshot: {
          ...snapshot,
          quote: [{ ...snapshot.quote[0]!, amount: 0 }],
        },
      })
    ).toBeNull()
  })

  it('echoes the quote and adds the acknowledgement only once confirmed', () => {
    expect(getFeeFields({}, true)).toEqual({})
    expect(getFeeFields({ feeSnapshot: snapshot }, false)).toEqual({
      feeScheduleId: 'platform-fee-default',
      feeScheduleVersion: 1,
      feeContentHash: 'hash-1',
    })
    expect(getFeeFields({ feeSnapshot: snapshot }, true)).toMatchObject({
      feeAcknowledgedHash: 'hash-1',
    })
  })
})
