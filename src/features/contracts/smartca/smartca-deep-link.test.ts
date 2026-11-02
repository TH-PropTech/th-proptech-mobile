import { describe, expect, it, vi } from 'vitest'
import {
  SMARTCA_APP_LINK,
  createSmartCaDeepLinkModule,
} from './smartca-deep-link'
import { createSmartCaNativeAdapter } from './smartca-native-adapter'

const input = {
  clientId: 'client-id',
  transactionId: 'provider-transaction',
  environment: 'DEMO' as const,
}

describe('SmartCA deep link fallback', () => {
  it('opens only the SmartCA app, without transaction details', async () => {
    const openUrl = vi.fn().mockResolvedValue(true)
    const adapter = createSmartCaNativeAdapter({
      nativeModule: createSmartCaDeepLinkModule(openUrl),
    })

    await expect(adapter.open(input)).resolves.toBeNull()
    expect(openUrl).toHaveBeenCalledWith(SMARTCA_APP_LINK)
  })

  it('reports SmartCA as not installed when the link cannot open', async () => {
    const adapter = createSmartCaNativeAdapter({
      nativeModule: createSmartCaDeepLinkModule(
        vi.fn().mockRejectedValue(new Error('No activity found'))
      ),
    })

    await expect(adapter.open(input)).resolves.toEqual({
      kind: 'unavailable',
      reason: 'not_installed',
    })
  })
})
