import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SavedSearchesScreen } from './saved-searches-screen'

const mocks = vi.hoisted(() => ({
  getSavedSearchesMobile: vi.fn(),
  getSearchAlertsMobile: vi.fn(),
  markAllSearchAlertsReadMobile: vi.fn(),
  markSearchAlertReadMobile: vi.fn(),
  showToast: vi.fn(),
}))

vi.mock('../../features/saved-searches/api/saved-search-api', () => ({
  getSavedSearchesMobile: mocks.getSavedSearchesMobile,
  getSearchAlertsMobile: mocks.getSearchAlertsMobile,
  markAllSearchAlertsReadMobile: mocks.markAllSearchAlertsReadMobile,
  markSearchAlertReadMobile: mocks.markSearchAlertReadMobile,
}))
vi.mock('../../features/saved-searches/components/SavedSearchCard', () => ({
  SavedSearchCard: 'SavedSearchCard',
}))
vi.mock('@/features/saved-searches/components/CreateSavedSearchModal', () => ({
  CreateSavedSearchModal: 'CreateSavedSearchModal',
}))
vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({ showToast: mocks.showToast }),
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
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('expo-router', () => ({
  router: { back: vi.fn(), push: vi.fn() },
}))
vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  FlatList: 'FlatList',
  Image: 'Image',
  Pressable: 'Pressable',
  RefreshControl: 'RefreshControl',
  Text: 'Text',
  View: 'View',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('SavedSearchesScreen', () => {
  beforeEach(() => {
    mocks.getSavedSearchesMobile.mockReset()
    mocks.getSearchAlertsMobile.mockReset()
    mocks.markAllSearchAlertsReadMobile.mockReset()
    mocks.markSearchAlertReadMobile.mockReset()
    mocks.showToast.mockReset()
    mocks.getSavedSearchesMobile.mockResolvedValue({ items: [] })
    mocks.getSearchAlertsMobile.mockResolvedValue({ items: [] })
  })

  it('renders Screen without padding, px-5 header, back button "Quay lại", and "Lưu mới" action', async () => {
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(createElement(SavedSearchesScreen))
    })

    const screen = renderer.root.findByType('Screen' as never)
    expect(screen.props.scroll).toBe(false)
    expect(screen.props.padded).toBe(false)

    const headerWrapper = renderer.root
      .findAllByType('View' as never)
      .find(node => node.props.className?.includes('px-5'))
    expect(headerWrapper).toBeDefined()

    const backButton = headerWrapper!
      .findAllByType('Pressable' as never)
      .find(node => node.props.accessibilityLabel === 'Quay lại')
    expect(backButton).toBeDefined()

    const createButton = headerWrapper!
      .findAllByType('Pressable' as never)
      .find(node =>
        node
          .findAllByType('Text' as never)
          .some(t => t.props.children === 'Lưu mới')
      )
    expect(createButton).toBeDefined()

    const titleText = headerWrapper!
      .findAllByType('Text' as never)
      .find(node => node.props.children === 'Tìm kiếm đã lưu & Cảnh báo')
    expect(titleText).toBeDefined()

    const modal = renderer.root.findByType('CreateSavedSearchModal' as never)
    expect(modal.props.visible).toBe(false)

    await act(async () => {
      createButton!.props.onPress()
    })

    expect(
      renderer.root.findByType('CreateSavedSearchModal' as never).props.visible
    ).toBe(true)
  })
})
