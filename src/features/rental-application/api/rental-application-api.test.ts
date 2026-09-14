import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  createRentalApplicationMobile,
  getRentalApplicationContextMobile,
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

  it('includes accepted terms version and hash when provided', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ _id: 'application-2' })

    await createRentalApplicationMobile({
      apartmentId: 'apartment-1',
      packageId: 'pkg-12',
      packageVersion: 3,
      occupants: 1,
      moveInDate: '2030-01-01',
      occupation: 'Designer',
      hasPets: false,
      disclosureVersion: 'rental-review-v1',
      acknowledgedDisclosureIds: ['listing-terms'],
      acceptedTermsVersion: 2,
      acceptedTermsHash:
        'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
    })

    expect(apiClient.post).toHaveBeenCalledWith('/rental-applications', {
      apartmentId: 'apartment-1',
      packageId: 'pkg-12',
      packageVersion: 3,
      occupants: 1,
      moveInDate: '2030-01-01',
      occupation: 'Designer',
      hasPets: false,
      disclosureVersion: 'rental-review-v1',
      acknowledgedDisclosureIds: ['listing-terms'],
      acceptedTermsVersion: 2,
      acceptedTermsHash:
        'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
    })
  })

  it('loads server-owned context before opening the review sheet', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      enabled: true,
      terms: {
        key: 'rental-service-terms',
        version: 1,
        hash: 'hash-123',
        url: 'https://th-proptech.vn/terms',
      },
    })
    const ctx = await getRentalApplicationContextMobile('apartment-1')
    expect(apiClient.get).toHaveBeenCalledWith(
      '/rental-applications/context/apartment-1'
    )
    expect(ctx.terms?.version).toBe(1)
  })

  it('correctly identifies stale terms errors', async () => {
    const { isRentalTermsStaleError } = await import('./rental-application-api')
    expect(isRentalTermsStaleError({ status: 409 })).toBe(true)
    expect(isRentalTermsStaleError({ response: { status: 409 } })).toBe(true)
    expect(isRentalTermsStaleError({ code: 'TERMS_STALE' })).toBe(true)
    expect(
      isRentalTermsStaleError(new Error('TERMS_STALE: terms have changed'))
    ).toBe(true)
    expect(isRentalTermsStaleError(new Error('Network error'))).toBe(false)
    expect(isRentalTermsStaleError(null)).toBe(false)
  })
})
