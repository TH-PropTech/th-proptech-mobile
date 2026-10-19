import { NativeEventEmitter, NativeModules } from 'react-native'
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
    return createSmartCaNativeAdapter({
      nativeModule,
      ...(getActiveTransactionId ? { getActiveTransactionId } : {}),
    })
  }

  const eventEmitter = new NativeEventEmitter(nativeModule as never)
  return createSmartCaNativeAdapter({
    nativeModule,
    ...(getActiveTransactionId ? { getActiveTransactionId } : {}),
    subscribe: listener => {
      const subscription = eventEmitter.addListener(RESULT_EVENT, listener)
      return () => subscription.remove()
    },
  })
}
