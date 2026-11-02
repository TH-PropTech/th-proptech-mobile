import { Linking, NativeEventEmitter, NativeModules } from 'react-native'
import { createSmartCaDeepLinkModule } from './smartca-deep-link'
import {
  createSmartCaNativeAdapter,
  type SmartCaNativeAdapter,
  type SmartCaNativeModule,
} from './smartca-native-adapter'

const RESULT_EVENT = 'VNPTSmartCAResult'

function resolveNativeModule(): SmartCaNativeModule | null {
  const candidate: unknown = NativeModules.VNPTSmartCA
  if (
    !candidate ||
    typeof candidate !== 'object' ||
    !('open' in candidate) ||
    typeof candidate.open !== 'function'
  ) {
    return null
  }
  return candidate as SmartCaNativeModule
}

export function createDefaultSmartCaNativeAdapter(
  getActiveTransactionId?: () => string | null | undefined
): SmartCaNativeAdapter {
  const nativeModule = resolveNativeModule()
  if (!nativeModule) {
    // Expo Go has no VNPTSmartCA module: open the app by deep link instead.
    return createSmartCaNativeAdapter({
      nativeModule: createSmartCaDeepLinkModule(url => Linking.openURL(url)),
      ...(getActiveTransactionId ? { getActiveTransactionId } : {}),
    })
  }

  const eventEmitter = new NativeEventEmitter(nativeModule as never)
  return createSmartCaNativeAdapter({
    nativeModule: createSmartCaDeepLinkModule(url => Linking.openURL(url)),
    ...(getActiveTransactionId ? { getActiveTransactionId } : {}),
    subscribe: listener => {
      const subscription = eventEmitter.addListener(RESULT_EVENT, listener)
      return () => subscription.remove()
    },
  })
}
