import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatScreen } from './chat-screen'

vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({ user: { id: 'u1' } }),
}))
vi.mock('@/features/direct-messaging/active-conversation', () => ({
  setActiveConversation: vi.fn(),
}))
vi.mock('@/features/direct-messaging/use-chat-thread', () => ({
  useChatThread: () => ({
    messages: [],
    failed: new Set(),
    pending: new Set(),
    loading: false,
    send: vi.fn(),
    retry: vi.fn(),
  }),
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
  FlatList: 'FlatList',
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
  })

  it('wraps AppHeader in px-5 with showBack inside Screen padded={false}', () => {
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(
        createElement(ChatScreen, {
          conversationId: 'c1',
          title: 'Nguyễn Văn A',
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
    expect(header.props.showBack).toBe(true)

    expect(renderer.root.findByType('FlatList' as never)).toBeDefined()
    expect(renderer.root.findByType('KeyboardComposer' as never)).toBeDefined()
  })
})
