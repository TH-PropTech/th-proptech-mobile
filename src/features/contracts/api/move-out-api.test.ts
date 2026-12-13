import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient, ApiClientError } from '@/shared/api/api-client'
import {
  acknowledgeDepositRefund,
  confirmMoveOutHandover,
  getDepositStatement,
  getMoveOutHandover,
  isMeterRegressionError,
  recordMoveOutHandover,
  reportMoveOutReturned,
  respondToDepositStatement,
} from './move-out-api'

vi.mock('@/shared/api/api-client', () => {
  class ApiClientError extends Error {
    constructor(
      message: string,
      readonly status: number,
      readonly body: unknown
    ) {
      super(message)
    }
  }
  return { ApiClientError, apiClient: { get: vi.fn(), post: vi.fn() } }
})

const get = vi.mocked(apiClient.get)
const post = vi.mocked(apiClient.post)

beforeEach(() => {
  vi.clearAllMocks()
})

describe('move-out api', () => {
  it('reads the handover and statement by contract id', async () => {
    get.mockResolvedValue({ _id: 'h1' })
    await expect(getMoveOutHandover('c 1')).resolves.toEqual({ _id: 'h1' })
    expect(get).toHaveBeenCalledWith('/move-out-handovers/contract/c%201')
    await getDepositStatement('c1')
    expect(get).toHaveBeenCalledWith(
      '/deposit-settlement-statements/contract/c1'
    )
  })

  it('treats 404 as not started (null) for both resources', async () => {
    get.mockRejectedValue(new ApiClientError('nf', 404, null))
    await expect(getMoveOutHandover('c1')).resolves.toBeNull()
    await expect(getDepositStatement('c1')).resolves.toBeNull()
  })

  it('rethrows other errors', async () => {
    get.mockRejectedValue(new ApiClientError('boom', 500, null))
    await expect(getMoveOutHandover('c1')).rejects.toThrow('boom')
    get.mockRejectedValue(new Error('offline'))
    await expect(getDepositStatement('c1')).rejects.toThrow('offline')
  })

  it('posts confirm, respond and acknowledge to the contract endpoints', async () => {
    post.mockResolvedValue({})
    await confirmMoveOutHandover('c1', 'hash')
    expect(post).toHaveBeenCalledWith(
      '/move-out-handovers/contract/c1/confirm',
      {
        handoverHash: 'hash',
      }
    )
    await respondToDepositStatement('c1', [
      { lineId: 'l1', decision: 'accept' },
    ])
    expect(post).toHaveBeenCalledWith(
      '/deposit-settlement-statements/contract/c1/respond',
      { responses: [{ lineId: 'l1', decision: 'accept' }] }
    )
    await acknowledgeDepositRefund('c1', 'r1')
    expect(post).toHaveBeenCalledWith(
      '/deposit-settlement-statements/contract/c1/refunds/r1/acknowledge',
      {}
    )
  })

  it('records the move-out handover with meter photos', async () => {
    post.mockResolvedValue({ _id: 'h1' })
    const input = {
      handedBackAt: '2030-02-01T09:00:00.000Z',
      electricity: 120,
      water: 30,
      keyCount: 2,
      meterPhotos: {
        electricity: ['https://x/e.jpg'],
        water: ['https://x/w.jpg'],
      },
    }
    await recordMoveOutHandover('c 1', input)
    expect(post).toHaveBeenCalledWith(
      '/move-out-handovers/contract/c%201',
      input
    )
  })

  it('recognises the meter regression conflict only from details.code', () => {
    const regression = new ApiClientError('x', 409, {
      code: 'HTTP_409',
      message: 'x',
      details: { code: 'METER_READING_REGRESSION' },
    })
    expect(isMeterRegressionError(regression)).toBe(true)
    expect(
      isMeterRegressionError(
        new ApiClientError('x', 409, {
          code: 'HTTP_409',
          message: 'x',
          details: {},
        })
      )
    ).toBe(false)
    expect(isMeterRegressionError(new Error('x'))).toBe(false)
  })
})

describe('reportMoveOutReturned', () => {
  it('posts the returned notice under the handover path', async () => {
    post.mockResolvedValue({})
    await reportMoveOutReturned('c 1', {
      returnedAt: '2030-03-01T12:00:00+07:00',
    })
    expect(post).toHaveBeenCalledWith(
      '/move-out-handovers/contract/c%201/returned-notice',
      { returnedAt: '2030-03-01T12:00:00+07:00' }
    )
  })
})
