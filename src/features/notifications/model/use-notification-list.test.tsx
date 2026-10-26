import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { NotificationItem } from '../api/notifications-api'
import { useNotificationList } from './use-notification-list'

const mocks = vi.hoisted(() => ({
  fetchNotifications: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}))

vi.mock('../api/notifications-api', () => mocks)
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function item(id: string, isRead = false): NotificationItem {
  return {
    _id: id,
    title: `Tiêu đề ${id}`,
    body: 'Nội dung',
    type: 'OTHER',
    isRead,
    createdAt: '2026-10-25T03:00:00.000Z',
  }
}

function page(items: NotificationItem[], pageNo: number, totalPages: number) {
  return { items, total: items.length, page: pageNo, limit: 20, totalPages }
}

const flush = (): Promise<void> => act(async () => Promise.resolve())

function mount(onChanged: () => void = vi.fn()) {
  let current: ReturnType<typeof useNotificationList> | undefined
  function Harness(): null {
    current = useNotificationList({ onChanged })
    return null
  }
  act(() => {
    create(createElement(Harness))
  })
  return (): ReturnType<typeof useNotificationList> => {
    if (!current) throw new Error('hook chưa được render')
    return current
  }
}

describe('useNotificationList', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    Object.values(mocks).forEach(mock => mock.mockReset())
    mocks.fetchNotifications.mockResolvedValue(
      page([item('n1'), item('n2', true)], 1, 1)
    )
    mocks.markNotificationRead.mockResolvedValue({})
    mocks.markAllNotificationsRead.mockResolvedValue({ success: true })
  })

  it('tải trang đầu khi mount: loading rồi ready', async () => {
    const hook = mount()
    expect(hook().status).toBe('loading')

    await flush()

    expect(mocks.fetchNotifications).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
    })
    expect(hook().status).toBe('ready')
    expect(hook().items.map(i => i._id)).toEqual(['n1', 'n2'])
    expect(hook().hasMore).toBe(false)
  })

  it('danh sách rỗng vẫn là ready (để hiện trạng thái rỗng)', async () => {
    mocks.fetchNotifications.mockResolvedValue(page([], 1, 1))
    const hook = mount()

    await flush()

    expect(hook().status).toBe('ready')
    expect(hook().items).toEqual([])
  })

  it('lỗi tải: status error và giữ danh sách cũ', async () => {
    mocks.fetchNotifications.mockRejectedValue(new Error('offline'))
    const hook = mount()

    await flush()

    expect(hook().status).toBe('error')
    expect(hook().items).toEqual([])
  })

  it('loadMore nối trang kế tiếp, không trùng id, dừng ở trang cuối', async () => {
    mocks.fetchNotifications
      .mockResolvedValueOnce(page([item('n1')], 1, 2))
      .mockResolvedValueOnce(page([item('n1'), item('n3')], 2, 2))
    const hook = mount()
    await flush()
    expect(hook().hasMore).toBe(true)

    await act(async () => hook().loadMore())

    expect(mocks.fetchNotifications).toHaveBeenLastCalledWith({
      page: 2,
      limit: 20,
    })
    expect(hook().items.map(i => i._id)).toEqual(['n1', 'n3'])
    expect(hook().hasMore).toBe(false)
  })

  it('loadMore khi đã hết trang không gọi API', async () => {
    const hook = mount()
    await flush()
    mocks.fetchNotifications.mockClear()

    await act(async () => hook().loadMore())

    expect(mocks.fetchNotifications).not.toHaveBeenCalled()
  })

  it('refresh tải lại từ trang 1 và thay thế danh sách', async () => {
    const hook = mount()
    await flush()
    mocks.fetchNotifications.mockResolvedValue(page([item('n9')], 1, 1))

    await act(async () => hook().refresh())

    expect(hook().items.map(i => i._id)).toEqual(['n9'])
    expect(hook().refreshing).toBe(false)
  })

  it('markRead đánh dấu đã đọc và báo onChanged để làm mới badge', async () => {
    const onChanged = vi.fn()
    const hook = mount(onChanged)
    await flush()

    let ok = false
    await act(async () => {
      ok = await hook().markRead('n1')
    })

    expect(ok).toBe(true)
    expect(mocks.markNotificationRead).toHaveBeenCalledWith('n1')
    expect(hook().items.find(i => i._id === 'n1')?.isRead).toBe(true)
    expect(onChanged).toHaveBeenCalledTimes(1)
  })

  it('markRead thông báo đã đọc: không gọi API', async () => {
    const hook = mount()
    await flush()

    await act(async () => {
      await hook().markRead('n2')
    })

    expect(mocks.markNotificationRead).not.toHaveBeenCalled()
  })

  it('markRead thất bại: trả false, giữ trạng thái chưa đọc', async () => {
    mocks.markNotificationRead.mockRejectedValue(new Error('500'))
    const onChanged = vi.fn()
    const hook = mount(onChanged)
    await flush()

    let ok = true
    await act(async () => {
      ok = await hook().markRead('n1')
    })

    expect(ok).toBe(false)
    expect(hook().items.find(i => i._id === 'n1')?.isRead).toBe(false)
    expect(onChanged).not.toHaveBeenCalled()
  })

  it('markAllRead đánh dấu mọi thông báo và báo onChanged', async () => {
    const onChanged = vi.fn()
    const hook = mount(onChanged)
    await flush()

    let ok = false
    await act(async () => {
      ok = await hook().markAllRead()
    })

    expect(ok).toBe(true)
    expect(hook().items.every(i => i.isRead)).toBe(true)
    expect(onChanged).toHaveBeenCalledTimes(1)
  })

  it('markAllRead thất bại: trả false và không đổi danh sách', async () => {
    mocks.markAllNotificationsRead.mockRejectedValue(new Error('500'))
    const hook = mount()
    await flush()

    let ok = true
    await act(async () => {
      ok = await hook().markAllRead()
    })

    expect(ok).toBe(false)
    expect(hook().items.find(i => i._id === 'n1')?.isRead).toBe(false)
  })
})
