import type {
  SmartCaNativeModule,
  SmartCaNativeOpenInput,
} from './smartca-native-adapter'

/**
 * Same URI the VNPT SmartCA Android SDK fires as an ACTION_VIEW intent
 * (Transaction.requestVNPTSmartCACallback). Used when the native module is
 * absent (Expo Go): the app still opens on the transaction, but no result
 * callback comes back, so the caller reconciles when the app returns to the
 * foreground.
 */
const SMARTCA_DEEP_LINK_BASE = 'vnptsmartca://smartca.vnpt.vn/'

export function buildSmartCaDeepLink(input: SmartCaNativeOpenInput): string {
  const tranId = encodeURIComponent(input.transactionId)
  const clientId = encodeURIComponent(input.clientId)
  return `${SMARTCA_DEEP_LINK_BASE}?action=getTransactionDetail&tranId=${tranId}&clientId=${clientId}`
}

export function createSmartCaDeepLinkModule(
  openUrl: (url: string) => Promise<unknown>
): SmartCaNativeModule {
  return {
    async open(input): Promise<void> {
      try {
        await openUrl(buildSmartCaDeepLink(input))
      } catch {
        throw Object.assign(new Error('VNPT SmartCA is not installed'), {
          code: 'SMARTCA_NOT_INSTALLED',
        })
      }
    },
  }
}
