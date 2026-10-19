import type { SmartCaEnvironment } from '@/shared/config/smartca-config'

export type SmartCaNativeResult =
  | { kind: 'approved' }
  | { kind: 'rejected' }
  | { kind: 'expired' }
  | { kind: 'transaction_invalid'; code: string }
  | { kind: 'provider_error'; code: string }
  | { kind: 'cancelled' }
  | { kind: 'invalid_payload' }
  | { kind: 'unavailable'; reason: 'not_installed' | 'native_missing' }

export interface SmartCaNativeOpenInput {
  clientId: string
  transactionId: string
  environment: SmartCaEnvironment
}

export interface SmartCaNativeModule {
  open(input: SmartCaNativeOpenInput): Promise<void>
}

export interface SmartCaNativeAdapter {
  open(input: SmartCaNativeOpenInput): Promise<SmartCaNativeResult | null>
  subscribe(listener: (result: SmartCaNativeResult) => void): () => void
  dispose(): void
}

interface CreateSmartCaNativeAdapterOptions {
  nativeModule?: SmartCaNativeModule | null
  subscribe?: (listener: (payload: unknown) => void) => () => void
  /**
   * Returns the active session's providerTransactionId, if any. When set, a
   * native callback for a different (stale) transaction is dropped instead
   * of being dispatched to listeners.
   */
  getActiveTransactionId?: () => string | null | undefined
}

function readTransactionId(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null
  const value = (payload as Record<string, unknown>).transactionId
  return typeof value === 'string' ? value : null
}

function readStatus(payload: Record<string, unknown>): string | null {
  if (typeof payload.status === 'string') return payload.status
  if (typeof payload.status === 'number') return String(payload.status)
  return null
}

export function normalizeSmartCaNativeResult(
  payload: unknown
): SmartCaNativeResult {
  if (!payload || typeof payload !== 'object') {
    return { kind: 'invalid_payload' }
  }
  const value = payload as Record<string, unknown>
  const status = readStatus(value)
  if (status === null) {
    return typeof value.resultCode === 'number'
      ? { kind: 'cancelled' }
      : { kind: 'invalid_payload' }
  }
  if (status === '0') return { kind: 'approved' }
  if (status === '1') return { kind: 'rejected' }
  if (status === '62002') return { kind: 'expired' }
  if (status === '62000' || status === '62001' || status === '62003') {
    return { kind: 'transaction_invalid', code: status }
  }
  return { kind: 'provider_error', code: status }
}

function callbackKey(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return String(payload)
  const value = payload as Record<string, unknown>
  return `${String(value.transactionId ?? '')}:${String(value.status ?? '')}:${String(value.resultCode ?? '')}`
}

function isNotInstalledError(cause: unknown): boolean {
  return (
    cause !== null &&
    typeof cause === 'object' &&
    'code' in cause &&
    cause.code === 'SMARTCA_NOT_INSTALLED'
  )
}

export function createSmartCaNativeAdapter(
  options: CreateSmartCaNativeAdapterOptions = {}
): SmartCaNativeAdapter {
  const listeners = new Set<(result: SmartCaNativeResult) => void>()
  const seenCallbacks = new Set<string>()
  let disposed = false
  const removeNativeListener = options.subscribe?.(payload => {
    if (disposed) return
    const key = callbackKey(payload)
    if (seenCallbacks.has(key)) return
    seenCallbacks.add(key)
    const activeTransactionId = options.getActiveTransactionId?.()
    if (activeTransactionId) {
      const callbackTransactionId = readTransactionId(payload)
      if (
        callbackTransactionId !== null &&
        callbackTransactionId !== activeTransactionId
      ) {
        return
      }
    }
    const result = normalizeSmartCaNativeResult(payload)
    for (const listener of listeners) listener(result)
  })

  return {
    async open(input): Promise<SmartCaNativeResult | null> {
      if (!options.nativeModule) {
        return { kind: 'unavailable', reason: 'native_missing' }
      }
      try {
        await options.nativeModule.open(input)
        return null
      } catch (cause: unknown) {
        return isNotInstalledError(cause)
          ? { kind: 'unavailable', reason: 'not_installed' }
          : { kind: 'provider_error', code: 'OPEN_FAILED' }
      }
    },
    subscribe(listener): () => void {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    dispose(): void {
      disposed = true
      listeners.clear()
      removeNativeListener?.()
    },
  }
}
