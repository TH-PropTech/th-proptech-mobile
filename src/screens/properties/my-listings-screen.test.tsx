import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MyListingsScreen } from './my-listings-screen'

const mocks = vi.hoisted(() => ({
  getMyListings: vi.fn(),
  showToast: vi.fn(),
  back: vi.fn(),
  push: vi.fn(),
}))

vi.mock('@/data/repository', () => ({
  mobileRepository: { getMyListings: mocks.getMyListings },
}))
vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({ showToast: mocks.showToast }),
}))
vi.mock('expo-router', () => ({
  router: { back: mocks.back, push: mocks.push },
}))
vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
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
vi.mock('@/shared/ui/button', () => ({ Button: 'Button' }))
vi.mock('@/features/apartment-posting/posting-status-card', () => ({
  PostingStatusCard: 'PostingStatusCard',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  FlatList: 'FlatList',
  Pressable: 'Pressable',
  RefreshControl: 'RefreshControl',
  ScrollView: 'ScrollView',
  Text: 'Text',
  View: 'View',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('MyListingsScreen', () => {
  beforeEach(() => {
    mocks.getMyListings.mockReset()
    mocks.showToast.mockReset()
    mocks.back.mockReset()
    mocks.push.mockReset()
    mocks.getMyListings.mockResolvedValue([])
  })

  it('wraps AppHeader in px-5 with showBack and preserves filter tabs', async () => {
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(createElement(MyListingsScreen))
    })

    const screen = renderer.root.findByType('Screen' as never)
    expect(screen.props.scroll).toBe(false)
    expect(screen.props.padded).toBe(false)

    const headerWrapper = renderer.root
      .findAllByType('View' as never)
      .find(node => node.props.className?.includes('px-5'))
    expect(headerWrapper).toBeDefined()

    const header = headerWrapper!.findByType('AppHeader' as never)
    expect(header.props.title).toBe('Quản lý tin đăng')
    expect(header.props.showBack).toBe(true)

    const filterTexts = renderer.root
      .findAllByType('Text' as never)
      .map(node => node.props.children)
    expect(filterTexts).toContain('Tất cả')
    expect(filterTexts).toContain('Chờ duyệt')
  })
})
