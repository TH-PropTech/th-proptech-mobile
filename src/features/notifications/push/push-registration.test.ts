import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  registerForPushNotifications,
  unregisterFromPushNotifications,
} from './push-registration'

const mocks = vi.hoisted(() => ({
  os: 'android',
  projectId: 'project-1' as string | undefined,
  getPermissionsAsync: vi.fn(),
  requestPermissionsAsync: vi.fn(),
  getExpoPushTokenAsync: vi.fn(),
  setNotificationChannelAsync: vi.fn(),
  registerPushToken: vi.fn(),
  unregisterPushToken: vi.fn(),
}))

vi.mock('react-native', () => ({
  Platform: {
    get OS(): string {
      return mocks.os
    },
  },
}))

vi.mock('expo-constants', () => ({
  default: {
    get expoConfig(): unknown {
      return mocks.projectId
        ? { extra: { eas: { projectId: mocks.projectId } } }
        : { extra: {} }
    },
    easConfig: null,
  },
}))

vi.mock('expo-notifications', () => ({
  AndroidImportance: { MAX: 5 },
  getPermissionsAsync: mocks.getPermissionsAsync,
  requestPermissionsAsync: mocks.requestPermissionsAsync,
  getExpoPushTokenAsync: mocks.getExpoPushTokenAsync,
  setNotificationChannelAsync: mocks.setNotificationChannelAsync,
}))

vi.mock('../api/notifications-api', () => ({
  registerPushToken: mocks.registerPushToken,
  unregisterPushToken: mocks.unregisterPushToken,
}))

describe('registerForPushNotifications', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mocks.os = 'android'
    mocks.projectId = 'project-1'
    mocks.getPermissionsAsync.mockReset().mockResolvedValue({
      granted: true,
      canAskAgain: true,
    })
    mocks.requestPermissionsAsync
      .mockReset()
      .mockResolvedValue({ granted: true })
    mocks.getExpoPushTokenAsync
      .mockReset()
      .mockResolvedValue({ data: 'ExponentPushToken[abc]' })
    mocks.setNotificationChannelAsync.mockReset().mockResolvedValue(null)
    mocks.registerPushToken.mockReset().mockResolvedValue({ success: true })
    mocks.unregisterPushToken.mockReset().mockResolvedValue({ success: true })
  })

  it('đã có quyền: lấy token theo projectId và gửi lên backend kèm nền tảng', async () => {
    await expect(registerForPushNotifications()).resolves.toEqual({
      status: 'registered',
      token: 'ExponentPushToken[abc]',
    })

    expect(mocks.requestPermissionsAsync).not.toHaveBeenCalled()
    expect(mocks.getExpoPushTokenAsync).toHaveBeenCalledWith({
      projectId: 'project-1',
    })
    expect(mocks.registerPushToken).toHaveBeenCalledWith(
      'ExponentPushToken[abc]',
      'android'
    )
  })

  it('chưa có quyền: xin quyền rồi đăng ký khi được cấp', async () => {
    mocks.getPermissionsAsync.mockResolvedValue({
      granted: false,
      canAskAgain: true,
    })

    const result = await registerForPushNotifications()

    expect(mocks.requestPermissionsAsync).toHaveBeenCalledTimes(1)
    expect(result.status).toBe('registered')
  })

  it('người dùng từ chối quyền: không lấy token, không gọi backend', async () => {
    mocks.getPermissionsAsync.mockResolvedValue({
      granted: false,
      canAskAgain: true,
    })
    mocks.requestPermissionsAsync.mockResolvedValue({ granted: false })

    await expect(registerForPushNotifications()).resolves.toEqual({
      status: 'denied',
    })

    expect(mocks.getExpoPushTokenAsync).not.toHaveBeenCalled()
    expect(mocks.registerPushToken).not.toHaveBeenCalled()
  })

  it('đã bị chặn vĩnh viễn (canAskAgain=false): không xin lại', async () => {
    mocks.getPermissionsAsync.mockResolvedValue({
      granted: false,
      canAskAgain: false,
    })

    await expect(registerForPushNotifications()).resolves.toEqual({
      status: 'denied',
    })

    expect(mocks.requestPermissionsAsync).not.toHaveBeenCalled()
  })

  it('Android: tạo kênh thông báo trước khi xin quyền', async () => {
    await registerForPushNotifications()

    expect(mocks.setNotificationChannelAsync).toHaveBeenCalledWith(
      'default',
      expect.objectContaining({ importance: 5 })
    )
  })

  it('iOS: không tạo kênh và gửi platform ios', async () => {
    mocks.os = 'ios'

    await registerForPushNotifications()

    expect(mocks.setNotificationChannelAsync).not.toHaveBeenCalled()
    expect(mocks.registerPushToken).toHaveBeenCalledWith(
      'ExponentPushToken[abc]',
      'ios'
    )
  })

  it('web: không hỗ trợ, không chạm vào thư viện thông báo', async () => {
    mocks.os = 'web'

    await expect(registerForPushNotifications()).resolves.toEqual({
      status: 'unavailable',
      reason: 'unsupported-platform',
    })

    expect(mocks.getPermissionsAsync).not.toHaveBeenCalled()
  })

  it('thiếu EAS projectId: không lấy token, báo lý do rõ ràng', async () => {
    mocks.projectId = undefined

    await expect(registerForPushNotifications()).resolves.toEqual({
      status: 'unavailable',
      reason: 'missing-project-id',
    })

    expect(mocks.getExpoPushTokenAsync).not.toHaveBeenCalled()
  })

  it('máy ảo hoặc lỗi Expo khi lấy token: không ném lỗi', async () => {
    mocks.getExpoPushTokenAsync.mockRejectedValue(new Error('no device'))

    await expect(registerForPushNotifications()).resolves.toEqual({
      status: 'unavailable',
      reason: 'token-error',
    })

    expect(mocks.registerPushToken).not.toHaveBeenCalled()
  })

  it('backend từ chối token: không ném lỗi', async () => {
    mocks.registerPushToken.mockRejectedValue(new Error('400'))

    await expect(registerForPushNotifications()).resolves.toEqual({
      status: 'unavailable',
      reason: 'backend-error',
    })
  })
})

describe('unregisterFromPushNotifications', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mocks.unregisterPushToken.mockReset().mockResolvedValue({ success: true })
  })

  it('hủy token đã đăng ký', async () => {
    await unregisterFromPushNotifications('ExponentPushToken[abc]')

    expect(mocks.unregisterPushToken).toHaveBeenCalledWith(
      'ExponentPushToken[abc]'
    )
  })

  it('không có token thì không gọi backend', async () => {
    await unregisterFromPushNotifications(null)

    expect(mocks.unregisterPushToken).not.toHaveBeenCalled()
  })

  it('lỗi mạng khi hủy không ném ra ngoài (đăng xuất vẫn tiếp tục)', async () => {
    mocks.unregisterPushToken.mockRejectedValue(new Error('offline'))

    await expect(
      unregisterFromPushNotifications('ExponentPushToken[abc]')
    ).resolves.toBeUndefined()
  })
})
