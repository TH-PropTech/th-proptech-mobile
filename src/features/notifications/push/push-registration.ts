import * as Notifications from 'expo-notifications'
import Constants from 'expo-constants'
import { Platform } from 'react-native'
import {
  registerPushToken,
  unregisterPushToken,
  type PushPlatform,
} from '../api/notifications-api'

export type PushRegistrationResult =
  | { status: 'registered'; token: string }
  | { status: 'denied' }
  | {
      status: 'unavailable'
      reason:
        | 'unsupported-platform'
        | 'missing-project-id'
        | 'token-error'
        | 'backend-error'
    }

const ANDROID_CHANNEL_ID = 'default'

function currentPlatform(): PushPlatform | null {
  return Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : null
}

function resolveProjectId(): string | null {
  const fromExtra: unknown = Constants.expoConfig?.extra?.eas?.projectId
  const fromEas: unknown = Constants.easConfig?.projectId
  const projectId = fromExtra ?? fromEas
  return typeof projectId === 'string' && projectId !== '' ? projectId : null
}

async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync()
  if (current.granted) return true
  if (!current.canAskAgain) return false
  const requested = await Notifications.requestPermissionsAsync()
  return requested.granted
}

/**
 * Xin quyền, lấy Expo push token và gửi lên backend. Không ném lỗi: thiếu
 * quyền, máy ảo hay lỗi mạng chỉ làm app không nhận push, vẫn dùng bình thường.
 */
export async function registerForPushNotifications(): Promise<PushRegistrationResult> {
  const platform = currentPlatform()
  if (platform === null) {
    return { status: 'unavailable', reason: 'unsupported-platform' }
  }

  if (platform === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Thông báo',
      importance: Notifications.AndroidImportance.MAX,
    })
  }

  if (!(await ensurePermission())) return { status: 'denied' }

  const projectId = resolveProjectId()
  if (projectId === null) {
    console.warn('Push disabled: missing EAS projectId in app config')
    return { status: 'unavailable', reason: 'missing-project-id' }
  }

  let token: string
  try {
    token = (await Notifications.getExpoPushTokenAsync({ projectId })).data
  } catch (error) {
    console.warn('Failed to get Expo push token:', error)
    return { status: 'unavailable', reason: 'token-error' }
  }

  try {
    await registerPushToken(token, platform)
  } catch (error) {
    console.warn('Failed to register push token:', error)
    return { status: 'unavailable', reason: 'backend-error' }
  }
  return { status: 'registered', token }
}

/** Hủy token của thiết bị khi đăng xuất; lỗi chỉ ghi log để đăng xuất vẫn tiếp tục. */
export async function unregisterFromPushNotifications(
  token: string | null
): Promise<void> {
  if (token === null) return
  try {
    await unregisterPushToken(token)
  } catch (error) {
    console.warn('Failed to unregister push token:', error)
  }
}
