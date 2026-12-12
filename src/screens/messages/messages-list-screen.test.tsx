import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ConversationSummary } from '@/features/direct-messaging/chat-api'
import { formatTime, MessagesListScreen } from './messages-list-screen'

const mocks = vi.hoisted(() => ({
  listConversations: vi.fn(),
  push: vi.fn(),
  on: vi.fn(() => vi.fn()),
}))

vi.mock('@/features/direct-messaging/chat-api', () => ({
  listConversations: mocks.listConversations,
}))
vi.mock('@/shared/realtime/realtime-client', () => ({
  realtime: { on: mocks.on },
}))
vi.mock('expo-router', () => ({
  router: { push: mocks.push },
}))
vi.mock('@/shared/ui/screen', () => ({
  Screen: ({
    children,
    ...props
  }: {
    children: ReactNode
    scroll?: boolean
    padded?: boolean
  }) => createElement('Screen', props, children),
}))
vi.mock('@/shared/ui/app-header', () => ({ AppHeader: 'AppHeader' }))
vi.mock('@/shared/ui/button', () => ({
  Button: ({
    children,
    onPress,
    ...props
  }: {
    children: ReactNode
    onPress?: () => void
  }) => createElement('Button', { onPress, ...props }, children),
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('react-native', () => ({
  FlatList: ({
    data,
    renderItem,
    ListEmptyComponent,
  }: {
    data: unknown[]
    renderItem: (info: { item: unknown; index: number }) => ReactNode
    ListEmptyComponent?: ReactNode
  }) =>
    createElement(
      'FlatList',
      null,
      data.length === 0
        ? ListEmptyComponent
        : data.map((item, index) => renderItem({ item, index }))
    ),
  Image: 'Image',
  Pressable: ({
    children,
    ...props
  }: {
    children: ReactNode
    [key: string]: unknown
  }) => createElement('Pressable', props, children),
  RefreshControl: 'RefreshControl',
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function makeConversation(
  overrides: Partial<ConversationSummary> = {}
): ConversationSummary {
  return {
    id: 'conv-1',
    apartmentId: 'apt-1',
    apartmentTitle: 'Căn hộ Landmark 81',
    apartmentImage: null,
    otherUserId: 'user-2',
    otherUserName: 'Nguyễn Văn A',
    myRole: 'tenant',
    lastMessage: {
      content: 'Xin chào',
      senderId: 'user-2',
      createdAt: '2026-12-10T09:30:00.000Z',
    },
    unreadCount: 0,
    updatedAt: '2026-12-10T09:30:00.000Z',
    ...overrides,
  }
}

describe('formatTime', () => {
  const now = new Date(2026, 11, 10, 14, 0, 0) // 10/12/2026 14:00 local

  it('returns time for today', () => {
    const today = new Date(2026, 11, 10, 9, 15, 0)
    expect(formatTime(today.toISOString(), now)).toBe(
      today.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    )
  })

  it('returns "Hôm qua" for yesterday', () => {
    const yesterday = new Date(2026, 11, 9, 20, 0, 0)
    expect(formatTime(yesterday.toISOString(), now)).toBe('Hôm qua')
  })

  it('returns dd/MM for older dates', () => {
    const older = new Date(2026, 11, 7, 10, 0, 0)
    expect(formatTime(older.toISOString(), now)).toBe('07/12')
  })

  it('returns empty string for invalid ISO', () => {
    expect(formatTime('not-a-date', now)).toBe('')
    expect(formatTime('', now)).toBe('')
  })
})

describe('MessagesListScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.listConversations.mockResolvedValue([])
  })

  it('wraps AppHeader in px-5 with showBack inside Screen padded={false}', async () => {
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(createElement(MessagesListScreen))
    })

    const screen = renderer.root.findByType('Screen' as never)
    expect(screen.props.scroll).toBe(false)
    expect(screen.props.padded).toBe(false)

    const headerWrapper = renderer.root
      .findAllByType('View' as never)
      .find(node => node.props.className?.includes('px-5'))
    expect(headerWrapper).toBeDefined()

    const header = headerWrapper!.findByType('AppHeader' as never)
    expect(header.props.title).toBe('Tin nhắn')
    expect(header.props.showBack).toBe(true)
  })

  it('renders empty state with chatbubbles-outline icon and "Khám phá căn hộ" button', async () => {
    mocks.listConversations.mockResolvedValue([])
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(createElement(MessagesListScreen))
    })

    const icons = renderer.root.findAllByType('Ionicons' as never)
    expect(icons.some(icon => icon.props.name === 'chatbubbles-outline')).toBe(
      true
    )

    const button = renderer.root.findByType('Button' as never)
    expect(button.props.children).toBe('Khám phá căn hộ')

    act(() => {
      button.props.onPress()
    })
    expect(mocks.push).toHaveBeenCalledWith('/(tabs)/explore')
  })

  it('renders unread row with bold text and badge, read row muted, and no-message row italic without time', async () => {
    const unread = makeConversation({
      id: 'c1',
      unreadCount: 3,
      lastMessage: {
        content: 'Tin chưa đọc',
        senderId: 'user-2',
        createdAt: '2026-12-10T09:30:00.000Z',
      },
    })
    const read = makeConversation({
      id: 'c2',
      unreadCount: 0,
      lastMessage: {
        content: 'Tin đã đọc',
        senderId: 'user-2',
        createdAt: '2026-12-10T08:00:00.000Z',
      },
    })
    const empty = makeConversation({
      id: 'c3',
      unreadCount: 0,
      lastMessage: null,
    })

    mocks.listConversations.mockResolvedValue([unread, read, empty])

    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(createElement(MessagesListScreen))
    })

    const rows = renderer.root
      .findAllByType('Pressable' as never)
      .filter(node =>
        String(node.props.accessibilityLabel ?? '').startsWith('Hội thoại với ')
      )
    expect(rows).toHaveLength(3)

    const [unreadRow, readRow, emptyRow] = rows
    if (!unreadRow || !readRow || !emptyRow) {
      throw new Error('Expected 3 conversation rows')
    }

    // Unread row: bold message + badge + home-outline fallback + role badge
    const unreadTexts = unreadRow.findAllByType('Text' as never)
    const unreadMsg = unreadTexts.find(t => t.props.children === 'Tin chưa đọc')
    expect(unreadMsg?.props.className).toContain('font-bold')
    expect(unreadMsg?.props.className).toContain('text-fg')
    expect(unreadTexts.some(t => t.props.children === 3)).toBe(true)
    expect(unreadTexts.some(t => t.props.children === 'Chủ nhà')).toBe(true)

    const unreadIcons = unreadRow.findAllByType('Ionicons' as never)
    expect(unreadIcons.some(i => i.props.name === 'home-outline')).toBe(true)

    // Read row: muted, not bold, no badge
    const readTexts = readRow.findAllByType('Text' as never)
    const readMsg = readTexts.find(t => t.props.children === 'Tin đã đọc')
    expect(readMsg?.props.className).toContain('text-muted')
    expect(readMsg?.props.className).not.toContain('font-bold')

    // No-message row: italic text-muted
    const emptyTexts = emptyRow.findAllByType('Text' as never)
    const emptyMsg = emptyTexts.find(
      t => t.props.children === 'Chưa có tin nhắn'
    )
    expect(emptyMsg?.props.className).toContain('italic')
    expect(emptyMsg?.props.className).toContain('text-muted')
  })

  it('renders apartmentImage thumbnail, filters unread/search, and passes apartmentId on press', async () => {
    const withImage = makeConversation({
      id: 'c1',
      apartmentId: 'apt-1',
      apartmentTitle: 'Căn hộ An Nhơn',
      apartmentImage: 'https://cdn.example.com/1.jpg',
      otherUserName: 'Thạch chủ nhà',
      unreadCount: 0,
    })
    const unreadItem = makeConversation({
      id: 'c2',
      apartmentId: 'apt-2',
      apartmentTitle: '151 An Phú Đông',
      apartmentImage: null,
      otherUserName: 'Lan quản lý',
      unreadCount: 2,
    })
    mocks.listConversations.mockResolvedValue([withImage, unreadItem])

    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(createElement(MessagesListScreen))
    })

    const images = renderer.root.findAllByType('Image' as never)
    expect(images).toHaveLength(1)
    expect(images[0]?.props.source).toEqual({
      uri: 'https://cdn.example.com/1.jpg',
    })

    const searchInput = renderer.root.findByType('TextInput' as never)
    act(() => {
      searchInput.props.onChangeText('Phú Đông')
    })
    const filteredRows = renderer.root
      .findAllByType('Pressable' as never)
      .filter(node =>
        String(node.props.accessibilityLabel ?? '').startsWith('Hội thoại với ')
      )
    expect(filteredRows).toHaveLength(1)
    expect(filteredRows[0]?.props.accessibilityLabel).toBe(
      'Hội thoại với Lan quản lý'
    )

    act(() => {
      filteredRows[0]?.props.onPress()
    })
    expect(mocks.push).toHaveBeenCalledWith({
      pathname: '/messages/c2',
      params: {
        title: 'Lan quản lý',
        apartmentId: 'apt-2',
        apartmentTitle: '151 An Phú Đông',
      },
    })
  })
})
