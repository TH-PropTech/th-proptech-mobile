import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createDefaultSmartCaNativeAdapter } from './smartca-native-bridge'

const { addListener, nativeOpen, remove } = vi.hoisted(() => ({
  addListener: vi.fn(),
  nativeOpen: vi.fn(),
  remove: vi.fn(),
}))

vi.mock('react-native', () => ({
  NativeModules: {
    VNPTSmartCA: { open: nativeOpen },
  },
  NativeEventEmitter: class {
    addListener = addListener
  },
}))

describe('SmartCA React Native bridge', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    addListener.mockReturnValue({ remove })
    nativeOpen.mockResolvedValue(undefined)
  })

  it('opens the native module and removes the native event listener', async () => {
    const adapter = createDefaultSmartCaNativeAdapter()

    await adapter.open({
      clientId: 'client-id',
      transactionId: 'provider-transaction',
      environment: 'DEMO',
    })
    adapter.dispose()

    expect(nativeOpen).toHaveBeenCalledWith({
      clientId: 'client-id',
      transactionId: 'provider-transaction',
      environment: 'DEMO',
    })
    expect(addListener).toHaveBeenCalledWith(
      'VNPTSmartCAResult',
      expect.any(Function)
    )
    expect(remove).toHaveBeenCalledTimes(1)
  })
})
