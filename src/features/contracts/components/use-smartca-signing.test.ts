import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MobileSmartCaSigningSession } from '../api/contracts-api'
import type {
  SmartCaNativeAdapter,
  SmartCaNativeResult,
} from '../smartca/smartca-native-adapter'
import {
  useSmartCaSigning,
  type UseSmartCaSigningDependencies,
} from './use-smartca-signing'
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

async function waitFor(assertion: () => void): Promise<void> {
  let lastError: unknown
  for (let attempt = 0; attempt < 10; attempt += 1) {
    try {
      assertion()
      return
    } catch (cause: unknown) {
      lastError = cause
      await act(async () => Promise.resolve())
    }
  }
  throw lastError
}

const { cancelSession, createSession, getCertificates, pollSession } =
  vi.hoisted(() => ({
    cancelSession: vi.fn(),
    createSession: vi.fn(),
    getCertificates: vi.fn(),
    pollSession: vi.fn(),
  }))

vi.mock('../api/contracts-api', () => ({
  cancelMobileSmartCaSigningSession: cancelSession,
  createMobileSmartCaSigningSession: createSession,
  getMobileSmartCaCertificates: getCertificates,
  pollMobileSmartCaSigningSession: pollSession,
}))

vi.mock('react-native', () => ({
  AppState: {
    addEventListener: vi.fn(() => ({ remove: vi.fn() })),
  },
}))

const pendingSession: MobileSmartCaSigningSession = {
  id: 'session-1',
  contractId: 'contract-1',
  signerId: 'tenant-1',
  signerRole: 'tenant',
  artifactHash: 'hash-1',
  providerTransactionId: 'provider-tx-1',
  status: 'pending',
  documentId: 'contract-1-r1',
  expiresAt: '2026-10-05T12:15:00.000Z',
}

interface HookHarness {
  dependencies: UseSmartCaSigningDependencies
  adapter: SmartCaNativeAdapter
  emitNativeResult: (result: SmartCaNativeResult) => void
  emitAppState: (state: 'active' | 'background' | 'inactive') => void
  dispose: ReturnType<typeof vi.fn>
  removeAppStateListener: ReturnType<typeof vi.fn>
  open: ReturnType<typeof vi.fn>
  advanceTime: (milliseconds: number) => void
}

function createHarness(
  now = Date.parse('2026-10-05T12:00:00.000Z')
): HookHarness {
  let currentNow = now
  let nativeListener: ((result: SmartCaNativeResult) => void) | undefined
  let appStateListener:
    | ((state: 'active' | 'background' | 'inactive') => void)
    | undefined
  const dispose = vi.fn()
  const removeAppStateListener = vi.fn()
  const open = vi.fn().mockResolvedValue(null)
  const adapter: SmartCaNativeAdapter = {
    open,
    subscribe: vi.fn(listener => {
      nativeListener = listener
      return () => {
        nativeListener = undefined
      }
    }),
    dispose,
  }
  return {
    adapter,
    dispose,
    removeAppStateListener,
    open,
    advanceTime: (milliseconds): void => {
      currentNow += milliseconds
    },
    dependencies: {
      createNativeAdapter: () => adapter,
      readConfig: () => ({ clientId: 'client-id', environment: 'DEMO' }),
      now: () => currentNow,
      addAppStateListener: (listener): (() => void) => {
        appStateListener = listener
        return removeAppStateListener
      },
    },
    emitNativeResult: result => nativeListener?.(result),
    emitAppState: state => appStateListener?.(state),
  }
}

describe('useSmartCaSigning', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getCertificates.mockResolvedValue({
      certificates: [{ serialNumber: 'cert-1' }],
    })
    createSession.mockResolvedValue(pendingSession)
    pollSession.mockResolvedValue(pendingSession)
    cancelSession.mockResolvedValue({
      ...pendingSession,
      status: 'cancelled',
    })
  })

  it('creates a session, opens SmartCA, and reconciles an approved callback once', async () => {
    const harness = createHarness()
    const { result } = renderHook(() =>
      useSmartCaSigning('contract-1', true, undefined, harness.dependencies)
    )
    await waitFor(() => expect(result.current.certificateSerial).toBe('cert-1'))

    await act(async () => result.current.submit())
    expect(harness.open).toHaveBeenCalledWith({
      clientId: 'client-id',
      transactionId: 'provider-tx-1',
      environment: 'DEMO',
    })

    await act(async () => harness.emitNativeResult({ kind: 'approved' }))
    expect(pollSession).toHaveBeenCalledTimes(1)
    expect(result.current.verifying).toBe(true)
    expect(result.current.nativeResult).toEqual({ kind: 'approved' })
  })

  it('deduplicates concurrent signals and applies the foreground cooldown', async () => {
    let resolvePoll:
      | ((session: MobileSmartCaSigningSession) => void)
      | undefined
    pollSession.mockImplementation(
      () =>
        new Promise<MobileSmartCaSigningSession>(resolve => {
          resolvePoll = resolve
        })
    )
    const harness = createHarness()
    const { result } = renderHook(() =>
      useSmartCaSigning('contract-1', true, undefined, harness.dependencies)
    )
    await waitFor(() => expect(result.current.certificateSerial).toBe('cert-1'))
    await act(async () => result.current.submit())

    act(() => harness.emitAppState('background'))
    act(() => harness.emitAppState('active'))
    act(() => harness.emitNativeResult({ kind: 'approved' }))
    act(() => void result.current.checkStatus())
    expect(pollSession).toHaveBeenCalledTimes(1)

    await act(async () => resolvePoll?.(pendingSession))
    act(() => harness.emitAppState('background'))
    act(() => harness.emitAppState('active'))
    expect(pollSession).toHaveBeenCalledTimes(1)
  })

  it('reconciles expiry once without periodic network polling', async () => {
    vi.useFakeTimers()
    const harness = createHarness(Date.parse('2026-10-05T12:14:59.500Z'))
    const { result, unmount } = renderHook(() =>
      useSmartCaSigning('contract-1', true, undefined, harness.dependencies)
    )
    await act(async () => Promise.resolve())
    await act(async () => result.current.submit())

    harness.advanceTime(2_000)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000)
    })
    expect(pollSession).toHaveBeenCalledTimes(1)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000)
    })
    expect(pollSession).toHaveBeenCalledTimes(1)

    unmount()
    vi.useRealTimers()
  })

  it('does not reconcile when the native app is unavailable', async () => {
    const harness = createHarness()
    harness.open.mockResolvedValue({
      kind: 'unavailable',
      reason: 'not_installed',
    })
    const { result } = renderHook(() =>
      useSmartCaSigning('contract-1', true, undefined, harness.dependencies)
    )
    await waitFor(() => expect(result.current.certificateSerial).toBe('cert-1'))

    await act(async () => result.current.submit())

    expect(result.current.nativeResult).toEqual({
      kind: 'unavailable',
      reason: 'not_installed',
    })
    expect(pollSession).not.toHaveBeenCalled()
  })

  it('cleans up native and AppState listeners on unmount', () => {
    const harness = createHarness()
    const { unmount } = renderHook(() =>
      useSmartCaSigning('contract-1', true, undefined, harness.dependencies)
    )

    unmount()

    expect(harness.dispose).toHaveBeenCalledTimes(1)
    expect(harness.removeAppStateListener).toHaveBeenCalledTimes(1)
  })

  it('cancels, retries with a new transaction, and reports signed once', async () => {
    const onSigned = vi.fn()
    const signed = { ...pendingSession, status: 'signed' as const }
    pollSession.mockResolvedValue(signed)
    const harness = createHarness()
    const { result } = renderHook(() =>
      useSmartCaSigning('contract-1', true, onSigned, harness.dependencies)
    )
    await waitFor(() => expect(result.current.certificateSerial).toBe('cert-1'))
    await act(async () => result.current.submit())
    await act(async () => result.current.cancel())
    expect(cancelSession).toHaveBeenCalledWith('contract-1', 'session-1')

    await act(async () => result.current.submit())
    await act(async () => harness.emitNativeResult({ kind: 'approved' }))
    await act(async () => result.current.checkStatus())

    expect(onSigned).toHaveBeenCalledTimes(1)
  })
})
