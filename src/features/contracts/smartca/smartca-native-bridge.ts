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

export function createDefaultSmartCaNativeAdapter(): SmartCaNativeAdapter {
  const nativeModule = resolveNativeModule()
  if (!nativeModule) {
    return createSmartCaNativeAdapter({ nativeModule })
  }

  const eventEmitter = new NativeEventEmitter(nativeModule as never)
  return createSmartCaNativeAdapter({
    nativeModule,
    subscribe: listener => {
      const subscription = eventEmitter.addListener(RESULT_EVENT, listener)
      return () => subscription.remove()
    },
  })
}
