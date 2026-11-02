import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SMARTCA_APP_LINK } from './smartca-deep-link'
import { createDefaultSmartCaNativeAdapter } from './smartca-native-bridge'

const { addListener, nativeOpen, openURL, remove } = vi.hoisted(() => ({
  addListener: vi.fn(),
  nativeOpen: vi.fn(),
  openURL: vi.fn(),
  remove: vi.fn(),
}))

vi.mock('react-native', () => ({
  Linking: { openURL },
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
    openURL.mockResolvedValue(true)
  })

  it('opens only the SmartCA app and removes the native event listener', async () => {
    const adapter = createDefaultSmartCaNativeAdapter()

    await adapter.open({
      clientId: 'client-id',
      transactionId: 'provider-transaction',
      environment: 'DEMO',
    })
    adapter.dispose()

    expect(openURL).toHaveBeenCalledWith(SMARTCA_APP_LINK)
    expect(nativeOpen).not.toHaveBeenCalled()
    expect(addListener).toHaveBeenCalledWith(
      'VNPTSmartCAResult',
      expect.any(Function)
    )
    expect(remove).toHaveBeenCalledTimes(1)
  })
})
