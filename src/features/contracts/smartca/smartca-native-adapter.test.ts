import { describe, expect, it, vi } from 'vitest'
import {
  createSmartCaNativeAdapter,
  normalizeSmartCaNativeResult,
} from './smartca-native-adapter'

describe('SmartCA native adapter', () => {
  it.each([
    ['0', { kind: 'approved' }],
    ['1', { kind: 'rejected' }],
    ['62002', { kind: 'expired' }],
    ['62000', { kind: 'transaction_invalid', code: '62000' }],
    ['62001', { kind: 'transaction_invalid', code: '62001' }],
    ['62003', { kind: 'transaction_invalid', code: '62003' }],
    ['60000', { kind: 'provider_error', code: '60000' }],
    ['64002', { kind: 'provider_error', code: '64002' }],
    ['99999', { kind: 'provider_error', code: '99999' }],
  ] as const)('maps VNPT status %s safely', (status, expected) => {
    expect(
      normalizeSmartCaNativeResult({ status, message: 'untrusted' })
    ).toEqual(expected)
  })

  it('maps Android cancellation and malformed payload without exposing message', () => {
    expect(normalizeSmartCaNativeResult({ resultCode: 1 })).toEqual({
      kind: 'cancelled',
    })
    expect(normalizeSmartCaNativeResult({ resultCode: 0 })).toEqual({
      kind: 'cancelled',
    })
    expect(normalizeSmartCaNativeResult('bad payload')).toEqual({
      kind: 'invalid_payload',
    })
    expect(
      JSON.stringify(
        normalizeSmartCaNativeResult({ status: '99999', message: 'secret' })
      )
    ).not.toContain('secret')
  })

  it('returns typed unavailable results when the app or native module is missing', async () => {
    const missing = createSmartCaNativeAdapter({ nativeModule: null })
    await expect(
      missing.open({
        clientId: 'client',
        transactionId: 'tx',
        environment: 'DEMO',
      })
    ).resolves.toEqual({ kind: 'unavailable', reason: 'native_missing' })

    const notInstalled = createSmartCaNativeAdapter({
      nativeModule: {
        open: vi.fn().mockRejectedValue({ code: 'SMARTCA_NOT_INSTALLED' }),
      },
    })
    await expect(
      notInstalled.open({
        clientId: 'client',
        transactionId: 'tx',
        environment: 'DEMO',
      })
    ).resolves.toEqual({ kind: 'unavailable', reason: 'not_installed' })
  })

  it('ignores duplicate callbacks and callbacks after dispose', () => {
    let emit: ((payload: unknown) => void) | undefined
    const onResult = vi.fn()
    const adapter = createSmartCaNativeAdapter({
      nativeModule: { open: vi.fn().mockResolvedValue(undefined) },
      subscribe: (listener): (() => void) => {
        emit = listener
        return () => {
          emit = undefined
        }
      },
    })
    adapter.subscribe(onResult)

    emit?.({ status: '0', transactionId: 'tx-1' })
    emit?.({ status: '0', transactionId: 'tx-1' })
    adapter.dispose()
    emit?.({ status: '1', transactionId: 'tx-1' })

    expect(onResult).toHaveBeenCalledTimes(1)
    expect(onResult).toHaveBeenCalledWith({ kind: 'approved' })
  })

  it('drops native callbacks for a transaction that is no longer active', () => {
    let emit: ((payload: unknown) => void) | undefined
    const onResult = vi.fn()
    let activeTransactionId: string | null = 'tx-current'
    const adapter = createSmartCaNativeAdapter({
      nativeModule: { open: vi.fn().mockResolvedValue(undefined) },
      subscribe: (listener): (() => void) => {
        emit = listener
        return () => {
          emit = undefined
        }
      },
      getActiveTransactionId: () => activeTransactionId,
    })
    adapter.subscribe(onResult)

    emit?.({ status: '0', transactionId: 'tx-stale' })
    expect(onResult).not.toHaveBeenCalled()

    emit?.({ status: '0', transactionId: 'tx-current' })
    expect(onResult).toHaveBeenCalledTimes(1)

    activeTransactionId = null
    emit?.({ status: '1', transactionId: 'tx-anything' })
    expect(onResult).toHaveBeenCalledTimes(2)
  })
})
