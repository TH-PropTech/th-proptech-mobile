import { createElement, type ReactNode } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { UseNotificationListResult } from '@/features/notifications/model/use-notification-list'
import { NotificationsScreen } from './notifications-screen'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  useNotificationList: vi.fn(),
  refreshUnreadCount: vi.fn(),
  showToast: vi.fn(),
}))

vi.mock('@/features/notifications/model/use-notification-list', () => ({
  useNotificationList: mocks.useNotificationList,
}))
vi.mock('expo-router', () => ({ router: { push: mocks.push } }))
vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({
    refreshUnreadCount: mocks.refreshUnreadCount,
    showToast: mocks.showToast,
  }),
}))
vi.mock('@/shared/ui/screen', () => ({
  Screen: ({ children }: { children: ReactNode }) =>
    createElement('Screen', null, children),
}))
vi.mock('@/shared/ui/app-header', () => ({ AppHeader: 'AppHeader' }))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Pressable: 'Pressable',
  RefreshControl: 'RefreshControl',
  Text: 'Text',
  View: 'View',
  FlatList: (props: {
    data: unknown[]
    renderItem: (info: { item: unknown }) => ReactNode
    ListHeaderComponent?: ReactNode
    ListEmptyComponent?: ReactNode
  }) =>
    createElement(
      'FlatList',
      null,
      props.ListHeaderComponent,
      props.data.length === 0
        ? props.ListEmptyComponent
        : props.data.map((item, index) =>
            createElement('Item', { key: index }, props.renderItem({ item }))
          )
    ),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const item = (id: string, isRead: boolean) => ({
  _id: id,
  title: `Tiêu đề ${id}`,
  body: 'Nội dung',
  type: 'OTHER',
  isRead,
  createdAt: '2026-10-25T03:00:00.000Z',
})

function list(
  overrides: Partial<UseNotificationListResult>
): UseNotificationListResult {
  return {
    items: [],
    status: 'ready',
    refreshing: false,
    hasMore: false,
    refresh: vi.fn().mockResolvedValue(undefined),
    loadMore: vi.fn().mockResolvedValue(undefined),
    markRead: vi.fn().mockResolvedValue(true),
    markAllRead: vi.fn().mockResolvedValue(true),
    ...overrides,
  }
}

function render(result: UseNotificationListResult): ReactTestInstance {
  mocks.useNotificationList.mockReturnValue(result)
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(createElement(NotificationsScreen))
  })
  if (!renderer) throw new Error('chưa render')
  return renderer.root
}

const texts = (root: ReactTestInstance): string[] =>
  root
    .findAllByType('Text' as never)
    .map(node => node.props.children as string)
    .filter(value => typeof value === 'string')

const pressableByLabel = (
  root: ReactTestInstance,
  text: string
): ReactTestInstance => {
  const target = root
    .findAllByType('Pressable' as never)
    .find(node =>
      node
        .findAllByType('Text' as never)
        .some(child => child.props.children === text)
    )
  if (!target) throw new Error(`Không thấy nút "${text}"`)
  return target
}

describe('NotificationsScreen', () => {
  beforeEach(() => {
    Object.values(mocks).forEach(mock => mock.mockReset())
  })

  it('đang tải: hiện vòng quay, chưa hiện danh sách', () => {
    const root = render(list({ status: 'loading' }))

    expect(root.findAllByType('ActivityIndicator' as never)).toHaveLength(1)
    expect(root.findAllByType('FlatList' as never)).toHaveLength(0)
  })

  it('lỗi và chưa có dữ liệu: thông báo tiếng Việt và nút Thử lại gọi refresh', () => {
    const result = list({ status: 'error' })
    const root = render(result)

    expect(texts(root).join(' ')).toContain('Không tải được thông báo')
    act(() => pressableByLabel(root, 'Thử lại').props.onPress())
    expect(result.refresh).toHaveBeenCalledTimes(1)
  })

  it('không có thông báo: hiện trạng thái rỗng và không có nút đọc tất cả', () => {
    const root = render(list({}))

    expect(texts(root)).toContain('Bạn chưa có thông báo nào')
    expect(texts(root)).not.toContain('Đánh dấu tất cả đã đọc')
  })

  it('có thông báo: hiện tiêu đề và nội dung, không lộ mã nội bộ', () => {
    const root = render(
      list({ items: [{ ...item('n1', false), type: 'PAYOUT_PENDING' }] })
    )

    const joined = texts(root).join(' ')
    expect(joined).toContain('Tiêu đề n1')
    expect(joined).not.toMatch(/PAYOUT_PENDING/)
  })

  it('chạm một thông báo chưa đọc: gọi markRead với đúng id', () => {
    const result = list({ items: [item('n1', false)] })
    const root = render(result)

    const row = root
      .findAllByType('Pressable' as never)
      .find(node => node.props.accessibilityLabel?.includes('Tiêu đề n1'))
    act(() => row?.props.onPress())

    expect(result.markRead).toHaveBeenCalledWith('n1')
  })

  it('thông báo có hợp đồng: đánh dấu đã đọc rồi mở đúng hợp đồng', async () => {
    const result = list({
      items: [{ ...item('n1', false), data: { contractId: 'c-9' } }],
    })
    const root = render(result)

    const row = root
      .findAllByType('Pressable' as never)
      .find(node => node.props.accessibilityLabel?.includes('Tiêu đề n1'))
    await act(async () => row?.props.onPress())

    expect(result.markRead).toHaveBeenCalledWith('n1')
    expect(mocks.push).toHaveBeenCalledWith('/contracts/c-9')
  })

  it('thông báo không gắn hợp đồng: chỉ đánh dấu đã đọc, không điều hướng', async () => {
    const result = list({ items: [item('n1', false)] })
    const root = render(result)

    const row = root
      .findAllByType('Pressable' as never)
      .find(node => node.props.accessibilityLabel?.includes('Tiêu đề n1'))
    await act(async () => row?.props.onPress())

    expect(mocks.push).not.toHaveBeenCalled()
  })

  it('markRead thất bại: báo lỗi bằng toast', async () => {
    const result = list({
      items: [item('n1', false)],
      markRead: vi.fn().mockResolvedValue(false),
    })
    const root = render(result)

    const row = root
      .findAllByType('Pressable' as never)
      .find(node => node.props.accessibilityLabel?.includes('Tiêu đề n1'))
    await act(async () => row?.props.onPress())

    expect(mocks.showToast).toHaveBeenCalledWith(
      'Không thể đánh dấu đã đọc. Vui lòng thử lại.',
      'error'
    )
  })

  it('có chưa đọc: nút đọc tất cả gọi markAllRead', async () => {
    const result = list({ items: [item('n1', false), item('n2', true)] })
    const root = render(result)

    await act(async () =>
      pressableByLabel(root, 'Đánh dấu tất cả đã đọc').props.onPress()
    )

    expect(result.markAllRead).toHaveBeenCalledTimes(1)
  })

  it('đã đọc hết: ẩn nút đọc tất cả', () => {
    const root = render(list({ items: [item('n1', true)] }))

    expect(texts(root)).not.toContain('Đánh dấu tất cả đã đọc')
  })

  it('markAllRead thất bại: báo lỗi bằng toast', async () => {
    const result = list({
      items: [item('n1', false)],
      markAllRead: vi.fn().mockResolvedValue(false),
    })
    const root = render(result)

    await act(async () =>
      pressableByLabel(root, 'Đánh dấu tất cả đã đọc').props.onPress()
    )

    expect(mocks.showToast).toHaveBeenCalledWith(
      'Không thể đánh dấu đã đọc. Vui lòng thử lại.',
      'error'
    )
  })

  it('đọc xong thì làm mới số chưa đọc ở header', () => {
    render(list({}))

    const options = mocks.useNotificationList.mock.calls[0]?.[0] as {
      onChanged: () => void
    }
    options.onChanged()

    expect(mocks.refreshUnreadCount).toHaveBeenCalledTimes(1)
  })
})
