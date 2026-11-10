import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api/api-client'
import {
  acceptTerminationRequest,
  acknowledgeTerminationRequest,
  cancelTerminationRequest,
  createTerminationRequest,
  downloadTerminationPdf,
  getTerminationGrounds,
  getTerminationRequests,
  isTerminationOpen,
  objectTerminationRequest,
  rejectTerminationRequest,
  type TerminationRequest,
} from './termination-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), getBlob: vi.fn() },
}))

describe('termination API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.get).mockResolvedValue([])
    vi.mocked(apiClient.post).mockResolvedValue({})
    vi.mocked(apiClient.getBlob).mockResolvedValue(new Blob())
  })

  it('calls the contract-scoped endpoints from the design table', async () => {
    const input = {
      mode: 'unilateral' as const,
      groundCode: 'X',
      reason: 'r',
      effectiveDate: '2030-02-01',
      idempotencyKey: 'k',
      confirmSignature: true as const,
    }
    await getTerminationGrounds('c 1')
    await getTerminationRequests('c1')
    await createTerminationRequest('c1', input)
    await acceptTerminationRequest('c1', 'r1', 'doc-hash-1')
    await rejectTerminationRequest('c1', 'r1', 'không')
    await cancelTerminationRequest('c1', 'r1')
    await acknowledgeTerminationRequest('c1', 'r1')
    await objectTerminationRequest('c1', 'r1', 'phản đối')
    await downloadTerminationPdf('c1', 'r1')

    expect(apiClient.get).toHaveBeenNthCalledWith(
      1,
      '/contracts/c%201/termination-grounds'
    )
    expect(apiClient.get).toHaveBeenNthCalledWith(
      2,
      '/contracts/c1/termination-requests'
    )
    const base = '/contracts/c1/termination-requests'
    expect(apiClient.post).toHaveBeenNthCalledWith(1, base, input)
    expect(apiClient.post).toHaveBeenNthCalledWith(2, `${base}/r1/accept`, {
      signatureHash: 'doc-hash-1',
    })
    expect(apiClient.post).toHaveBeenNthCalledWith(3, `${base}/r1/reject`, {
      note: 'không',
    })
    expect(apiClient.post).toHaveBeenNthCalledWith(4, `${base}/r1/cancel`, {})
    expect(apiClient.post).toHaveBeenNthCalledWith(
      5,
      `${base}/r1/acknowledge`,
      {}
    )
    expect(apiClient.post).toHaveBeenNthCalledWith(6, `${base}/r1/object`, {
      note: 'phản đối',
    })
    expect(apiClient.getBlob).toHaveBeenCalledWith(`${base}/r1/pdf`)
  })

  it('propagates API failures', async () => {
    vi.mocked(apiClient.post).mockRejectedValueOnce(new Error('409'))
    await expect(
      acceptTerminationRequest('c1', 'r1', 'doc-hash-1')
    ).rejects.toThrow('409')
  })

  it('treats pending, accepted and delivered as open', () => {
    const make = (status: TerminationRequest['status']): TerminationRequest =>
      ({ status }) as TerminationRequest
    expect(isTerminationOpen(make('pending-counterparty'))).toBe(true)
    expect(isTerminationOpen(make('accepted'))).toBe(true)
    expect(isTerminationOpen(make('delivered'))).toBe(true)
    for (const s of ['rejected', 'cancelled', 'effective'] as const) {
      expect(isTerminationOpen(make(s))).toBe(false)
    }
  })
})
