import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  issueMobileSigningGrant,
  signMobileContract,
  verifyMobileContract,
} from './contracts-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    getBlob: vi.fn(),
  },
}))

describe('mobile contracts API', () => {
  beforeEach(() => vi.clearAllMocks())

  it('passes eKYC and OTP grant references to the signing boundary', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ isValid: true })
    vi.mocked(apiClient.post).mockResolvedValue({ grantId: 'grant-1' })
    vi.mocked(apiClient.put).mockResolvedValue({ _id: 'contract-1' })

    await verifyMobileContract('contract-1')
    await issueMobileSigningGrant('contract-1', 'bio-1', 'otp-1')
    await signMobileContract('contract-1', 'grant-1')

    expect(apiClient.get).toHaveBeenCalledWith('/contracts/contract-1/verify')
    expect(apiClient.post).toHaveBeenCalledWith(
      '/contracts/contract-1/signing-grant',
      { biometricGrantId: 'bio-1', otpSessionId: 'otp-1' }
    )
    expect(apiClient.put).toHaveBeenCalledWith('/contracts/contract-1/sign', {
      signingGrantId: 'grant-1',
    })
  })
})
