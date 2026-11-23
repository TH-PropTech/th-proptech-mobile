import Constants from 'expo-constants'
import { Platform } from 'react-native'

type ExpoAndroidConfig = { config?: { googleMaps?: { apiKey?: string } } }

/**
 * Bản đồ Google trên Android cần API key cấu hình lúc build
 * (`android.config.googleMaps.apiKey` trong app.json). Thiếu key thì MapView làm
 * app crash ("API key not found"), nên chỉ bật chế độ bản đồ khi có key.
 */
export function isMapAvailable(
  platform: string = Platform.OS,
  android: ExpoAndroidConfig | undefined = Constants.expoConfig?.android as
    | ExpoAndroidConfig
    | undefined
): boolean {
  if (platform !== 'android') return true
  return Boolean(android?.config?.googleMaps?.apiKey?.trim())
}
