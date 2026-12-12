import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatScreen } from './chat-screen'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  useChatThread: vi.fn(),
}))

vi.mock('expo-router', () => ({
  router: { push: mocks.push },
}))
vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({ user: { id: 'u1' } }),
}))
vi.mock('@/features/direct-messaging/active-conversation', () => ({
  setActiveConversation: vi.fn(),
}))
vi.mock('@/features/direct-messaging/use-chat-thread', () => ({
  useChatThread: mocks.useChatThread,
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
vi.mock('@/shared/ui/keyboard-composer', () => ({
  KeyboardComposer: ({ children }: { children: ReactNode }) =>
    createElement('KeyboardComposer', null, children),
  KeyboardListSpacer: 'KeyboardListSpacer',
}))
vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  FlatList: ({
    data,
    renderItem,
    ListEmptyComponent,
    onScroll,
  }: {
    data: unknown[]
    renderItem: (info: { item: unknown; index: number }) => ReactNode
    ListEmptyComponent?: ReactNode
    onScroll?: (event: unknown) => void
  }) =>
    createElement(
      'FlatList',
      { onScroll },
      data.length === 0
        ? ListEmptyComponent
        : data.map((item, index) => renderItem({ item, index }))
    ),
  Pressable: 'Pressable',
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('ChatScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.useChatThread.mockReturnValue({
      messages: [],
      failed: new Set(),
      pending: new Set(),
      loading: false,
      send: vi.fn(),
      retry: vi.fn(),
    })
  })

  it('wraps AppHeader in px-5 with showBack inside Screen padded={false}', () => {
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(
        createElement(ChatScreen, {
          conversationId: 'c1',
          title: 'Nguyễn Văn A',
          apartmentId: 'apt-1',
          apartmentTitle: 'Căn hộ An Nhơn',
        })
      )
    })

    const screen = renderer.root.findByType('Screen' as never)
    expect(screen.props.scroll).toBe(false)
    expect(screen.props.padded).toBe(false)

    const headerWrapper = renderer.root
      .findAllByType('View' as never)
      .find(node => node.props.className?.includes('px-5'))
    expect(headerWrapper).toBeDefined()

    const header = headerWrapper!.findByType('AppHeader' as never)
    expect(header.props.title).toBe('Nguyễn Văn A')
    expect(header.props.subtitle).toBe('Căn hộ An Nhơn')
    expect(header.props.showBack).toBe(true)

    const input = renderer.root.findByType('TextInput' as never)
    expect(input.props.multiline).toBe(true)

    expect(renderer.root.findByType('FlatList' as never)).toBeDefined()
    expect(renderer.root.findByType('KeyboardComposer' as never)).toBeDefined()
  })

  it('populates TextInput when tapping a quick-reply chip in empty thread', () => {
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(
        createElement(ChatScreen, {
          conversationId: 'c1',
          title: 'Nguyễn Văn A',
        })
      )
    })

    const chip = renderer.root
      .findAllByType('Pressable' as never)
      .find(node =>
        node
          .findAllByType('Text' as never)
          .some(t => t.props.children === 'Căn này còn trống không ạ?')
      )
    expect(chip).toBeDefined()

    act(() => {
      chip!.props.onPress()
    })

    const input = renderer.root.findByType('TextInput' as never)
    expect(input.props.value).toBe('Căn này còn trống không ạ?')
  })

  it('shows "Tin mới nhất" button when scrolled past threshold', () => {
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(
        createElement(ChatScreen, {
          conversationId: 'c1',
          title: 'Nguyễn Văn A',
        })
      )
    })

    const list = renderer.root.findByType('FlatList' as never)
    act(() => {
      list.props.onScroll({ nativeEvent: { contentOffset: { y: 240 } } })
    })

    const scrollBtn = renderer.root
      .findAllByType('Pressable' as never)
      .find(node => node.props.accessibilityLabel === 'Tin mới nhất')
    expect(scrollBtn).toBeDefined()
  })
})
