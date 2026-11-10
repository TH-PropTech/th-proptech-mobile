import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../api/termination-api'
import {
  describeTerminationError,
  readApiErrorCode,
  useContractTermination,
} from './use-contract-termination'
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

interface HookRenderResult<T> {
  result: { readonly current: T }
  unmount: () => void
}

function renderHook<T>(callback: () => T): HookRenderResult<T> {
  let current: T | undefined
  let renderer: ReactTestRenderer | undefined
  function HookHarness(): null {
    current = callback()
    return null
  }
  act(() => {
    renderer = create(createElement(HookHarness))
  })
  return {
    result: {
      get current(): T {
        if (current === undefined) throw new Error('HOOK_NOT_RENDERED')
        return current
      },
    },
    unmount: () => act(() => renderer?.unmount()),
  }
}

vi.mock('../api/termination-api', () => ({
  getTerminationRequests: vi.fn(),
  getTerminationGrounds: vi.fn(),
  createTerminationRequest: vi.fn(),
  acceptTerminationRequest: vi.fn(),
  rejectTerminationRequest: vi.fn(),
  cancelTerminationRequest: vi.fn(),
  acknowledgeTerminationRequest: vi.fn(),
  objectTerminationRequest: vi.fn(),
  isTerminationOpen: (req: api.TerminationRequest) =>
    ['pending-counterparty', 'accepted', 'delivered'].includes(req.status),
}))

const sampleRequest: api.TerminationRequest = {
  _id: 'r1',
  contractId: 'c1',
  mode: 'unilateral',
  initiatorRole: 'tenant',
  initiatorId: 'u1',
  counterpartyId: 'u2',
  groundCode: 'LNO_172_3_A',
  reason: 'Không sửa nhà',
  attachments: [],
  effectiveDate: '2026-12-08',
  noticeDaysApplied: 30,
  status: 'delivered',
  deliveredAt: '2026-11-08T00:00:00.000Z',
  response: null,
  documentHash: 'h',
  createdAt: '2026-11-08',
  updatedAt: '2026-11-08',
}

const sampleGround: api.TerminationGround = {
  code: 'LNO_172_3_A',
  citation: 'Điểm a khoản 3 Điều 172',
  description: 'Không sửa chữa nhà',
}

describe('useContractTermination', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.getTerminationRequests).mockResolvedValue([sampleRequest])
    vi.mocked(api.getTerminationGrounds).mockResolvedValue([sampleGround])
    vi.mocked(api.createTerminationRequest).mockResolvedValue(sampleRequest)
    vi.mocked(api.acceptTerminationRequest).mockResolvedValue(sampleRequest)
    vi.mocked(api.rejectTerminationRequest).mockResolvedValue(sampleRequest)
    vi.mocked(api.cancelTerminationRequest).mockResolvedValue(sampleRequest)
    vi.mocked(api.acknowledgeTerminationRequest).mockResolvedValue(
      sampleRequest
    )
    vi.mocked(api.objectTerminationRequest).mockResolvedValue(sampleRequest)
  })

  it('loads requests and grounds on mount and exposes the open request', async () => {
    let hook!: HookRenderResult<ReturnType<typeof useContractTermination>>
    await act(async () => {
      hook = renderHook(() => useContractTermination('c1'))
    })

    expect(hook.result.current.isLoading).toBe(false)
    expect(hook.result.current.requests).toEqual([sampleRequest])
    expect(hook.result.current.grounds).toEqual([sampleGround])
    expect(hook.result.current.openRequest).toEqual(sampleRequest)
  })

  it('does not call accept when the request is not in the loaded list', async () => {
    let hook!: HookRenderResult<ReturnType<typeof useContractTermination>>
    await act(async () => {
      hook = renderHook(() => useContractTermination('c1'))
    })

    let ok = true
    await act(async () => {
      ok = await hook.result.current.accept('missing')
    })

    expect(ok).toBe(false)
    expect(api.acceptTerminationRequest).not.toHaveBeenCalled()
    expect(hook.result.current.actionError).not.toBeNull()
  })

  it('handles null contractId gracefully', async () => {
    let hook!: HookRenderResult<ReturnType<typeof useContractTermination>>
    await act(async () => {
      hook = renderHook(() => useContractTermination(null))
    })

    expect(hook.result.current.isLoading).toBe(false)
    expect(hook.result.current.requests).toEqual([])
    expect(hook.result.current.openRequest).toBeNull()
  })

  it('runs mutations and notifies onChanged', async () => {
    const onChanged = vi.fn()
    let hook!: HookRenderResult<ReturnType<typeof useContractTermination>>
    await act(async () => {
      hook = renderHook(() => useContractTermination('c1', onChanged))
    })

    let ok = false
    await act(async () => {
      ok = await hook.result.current.accept('r1')
    })
    expect(ok).toBe(true)
    expect(api.acceptTerminationRequest).toHaveBeenCalledWith('c1', 'r1', 'h')
    expect(onChanged).toHaveBeenCalledTimes(1)

    await act(async () => {
      ok = await hook.result.current.reject('r1', 'lý do')
    })
    expect(ok).toBe(true)
    expect(api.rejectTerminationRequest).toHaveBeenCalledWith(
      'c1',
      'r1',
      'lý do'
    )

    await act(async () => {
      ok = await hook.result.current.cancel('r1')
    })
    expect(ok).toBe(true)
    expect(api.cancelTerminationRequest).toHaveBeenCalledWith('c1', 'r1')

    await act(async () => {
      ok = await hook.result.current.acknowledge('r1')
    })
    expect(ok).toBe(true)
    expect(api.acknowledgeTerminationRequest).toHaveBeenCalledWith('c1', 'r1')

    await act(async () => {
      ok = await hook.result.current.objectTo('r1', 'ghi chú')
    })
    expect(ok).toBe(true)
    expect(api.objectTerminationRequest).toHaveBeenCalledWith(
      'c1',
      'r1',
      'ghi chú'
    )
  })

  it('handles errors cleanly and maps codes via describeTerminationError', async () => {
    const err = {
      body: {
        code: 'CONTRACT_TERMINATION_ALREADY_OPEN',
        message: 'already open',
      },
    }
    vi.mocked(api.createTerminationRequest).mockRejectedValueOnce(err)

    let hook!: HookRenderResult<ReturnType<typeof useContractTermination>>
    await act(async () => {
      hook = renderHook(() => useContractTermination('c1'))
    })

    let ok = true
    await act(async () => {
      ok = await hook.result.current.create({
        mode: 'agreement',
        groundCode: 'MUTUAL',
        reason: 'thỏa thuận',
        effectiveDate: '2026-12-01',
        idempotencyKey: 'idemp-1',
        confirmSignature: true,
      })
    })

    expect(ok).toBe(false)
    expect(hook.result.current.actionError).toBe(
      'Hợp đồng đang có một yêu cầu chấm dứt chưa hoàn tất.'
    )
  })

  it('maps known error codes correctly', () => {
    expect(readApiErrorCode({ body: { code: 'TEST_CODE' } })).toBe('TEST_CODE')
    expect(readApiErrorCode({ code: 'DIRECT_CODE' })).toBe('DIRECT_CODE')
    expect(
      readApiErrorCode(new Error('CONTRACT_TERMINATION_ACCESS_DENIED'))
    ).toBe('CONTRACT_TERMINATION_ACCESS_DENIED')

    expect(
      describeTerminationError({
        body: {
          code: 'TERMINATION_NOTICE_TOO_SHORT',
          message: '',
        },
      })
    ).toBe('Ngày chấm dứt quá sớm so với thời hạn báo trước tối thiểu.')

    expect(
      describeTerminationError({
        body: {
          code: 'CONTRACT_TERMINATION_ACCESS_DENIED',
          message: '',
        },
      })
    ).toBe('Bạn không có quyền thực hiện thao tác này với hợp đồng.')
  })
})
