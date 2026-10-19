import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  cancelMobileSmartCaSigningSession,
  createMobileSmartCaSigningSession,
  downloadMobileContract,
  getMobileContract,
  getMobileContractView,
  issueMobileSigningGrant,
  pollMobileSmartCaSigningSession,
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

  it('uses the canonical contract view and dedicated SmartCA session endpoints', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      contract: {
        id: 'contract-1',
        code: 'HD-1',
        status: 'awaiting-signature',
      },
    })
    vi.mocked(apiClient.post).mockResolvedValue({
      id: 'session-1',
      status: 'pending-user-confirmation',
    })

    await getMobileContractView('contract-1')
    await createMobileSmartCaSigningSession('contract-1')
    await pollMobileSmartCaSigningSession('contract-1', 'session-1')
    await cancelMobileSmartCaSigningSession('contract-1', 'session-1')

    expect(apiClient.get).toHaveBeenCalledWith('/contracts/contract-1/view')
    expect(apiClient.post).toHaveBeenNthCalledWith(
      1,
      '/contracts/contract-1/smartca/signing-sessions',
      {}
    )
    expect(apiClient.post).toHaveBeenNthCalledWith(
      2,
      '/contracts/contract-1/smartca/signing-sessions/session-1/poll',
      {}
    )
    expect(apiClient.post).toHaveBeenNthCalledWith(
      3,
      '/contracts/contract-1/smartca/signing-sessions/session-1/cancel',
      {}
    )
  })

  it('creates a SmartCA session without sending any SmartCA credential', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      id: 'session-1',
      status: 'pending',
      documentId: 'contract-1-r2',
    })

    const session = await createMobileSmartCaSigningSession('contract-1', {
      idempotencyKey: 'key-1',
      certificateSerial: 'serial-1',
    })

    expect(apiClient.post).toHaveBeenCalledWith(
      '/contracts/contract-1/smartca/signing-sessions',
      { idempotencyKey: 'key-1', certificateSerial: 'serial-1' }
    )
    const body = vi.mocked(apiClient.post).mock.calls[0]?.[1] as object
    expect(Object.keys(body).sort()).toEqual([
      'certificateSerial',
      'idempotencyKey',
    ])
    expect(session.documentId).toBe('contract-1-r2')
  })

  it('encodes contract ids containing special characters in the path and query', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({})
    vi.mocked(apiClient.getBlob).mockResolvedValue(new Blob())

    const trickyId = 'c/1?&=#id'

    await getMobileContract(trickyId)
    await downloadMobileContract(trickyId, 'pdf')

    expect(apiClient.get).toHaveBeenCalledWith(
      `/contracts/${encodeURIComponent(trickyId)}`
    )
    expect(apiClient.getBlob).toHaveBeenCalledWith(
      `/contracts/${encodeURIComponent(trickyId)}/pdf?format=pdf`
    )
  })
})
