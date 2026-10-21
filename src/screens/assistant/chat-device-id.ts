import * as SecureStore from 'expo-secure-store'

const KEY = 'ai_device_id'

const newId = (): string =>
  'mobile-device-' +
  Math.random().toString(36).substring(2, 12) +
  Date.now().toString(36)

/**
 * The guest session id of the chat. It is kept on the phone so a guest keeps the conversation when the
 * screen is opened again; if secure storage is unavailable a fresh id is used for this run only.
 */
export async function getChatDeviceId(): Promise<string> {
  try {
    const stored = await SecureStore.getItemAsync(KEY)
    if (stored) return stored
    const created = newId()
    await SecureStore.setItemAsync(KEY, created)
    return created
  } catch {
    return newId()
  }
}
