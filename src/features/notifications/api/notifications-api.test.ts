import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
  registerPushToken,
  unregisterPushToken,
} from './notifications-api'

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}))

vi.mock('@/shared/api/api-client', () => ({ apiClient: mocks }))

describe('mobile notifications api', () => {
  beforeEach(() => {
    Object.values(mocks).forEach(mock => mock.mockReset())
  })

  it('tải danh sách kèm phân trang', async () => {
    mocks.get.mockResolvedValue({ items: [], total: 0 })

    await fetchNotifications({ page: 2, limit: 20 })

    expect(mocks.get).toHaveBeenCalledWith('/notifications?page=2&limit=20')
  })

  it('tải danh sách không tham số thì không thêm query', async () => {
    mocks.get.mockResolvedValue({ items: [], total: 0 })

    await fetchNotifications()

    expect(mocks.get).toHaveBeenCalledWith('/notifications')
  })

  it('lấy số chưa đọc dạng số', async () => {
    mocks.get.mockResolvedValue({ count: 7 })

    await expect(fetchUnreadCount()).resolves.toBe(7)
    expect(mocks.get).toHaveBeenCalledWith('/notifications/unread-count')
  })

  it('đánh dấu đã đọc một thông báo bằng PATCH, id được mã hóa', async () => {
    mocks.patch.mockResolvedValue({})

    await markNotificationRead('a/b')

    expect(mocks.patch).toHaveBeenCalledWith('/notifications/a%2Fb/read', {})
  })

  it('đánh dấu tất cả đã đọc bằng PATCH read-all', async () => {
    mocks.patch.mockResolvedValue({ success: true })

    await markAllNotificationsRead()

    expect(mocks.patch).toHaveBeenCalledWith('/notifications/read-all', {})
  })

  it('đăng ký push token kèm nền tảng', async () => {
    mocks.post.mockResolvedValue({ success: true })

    await registerPushToken('ExponentPushToken[abc]', 'android')

    expect(mocks.post).toHaveBeenCalledWith('/notifications/push-tokens', {
      token: 'ExponentPushToken[abc]',
      platform: 'android',
    })
  })

  it('hủy push token: mã hóa token vì chứa dấu [ ]', async () => {
    mocks.delete.mockResolvedValue({ success: true })

    await unregisterPushToken('ExponentPushToken[abc]')

    expect(mocks.delete).toHaveBeenCalledWith(
      `/notifications/push-tokens/${encodeURIComponent('ExponentPushToken[abc]')}`
    )
  })

  it('lan truyền lỗi từ API client', async () => {
    mocks.get.mockRejectedValue(new Error('offline'))

    await expect(fetchUnreadCount()).rejects.toThrow('offline')
  })
})
