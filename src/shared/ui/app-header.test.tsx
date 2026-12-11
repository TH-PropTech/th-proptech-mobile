import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { AppHeader } from './app-header'

vi.mock('react-native', () => ({
  Image: 'Image',
  Pressable: 'Pressable',
  Text: 'Text',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('expo-router', () => ({
  router: { back: vi.fn(), push: vi.fn() },
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function renderHeader(
  props: Parameters<typeof AppHeader>[0]
): ReactTestRenderer {
  let renderer!: ReactTestRenderer
  act(() => {
    renderer = create(createElement(AppHeader, props))
  })
  return renderer
}

describe('AppHeader', () => {
  it('renders identical tree when actions is omitted', () => {
    const onBack = vi.fn()
    const withoutActions = renderHeader({
      title: 'Thông báo',
      showBack: true,
      onBack,
    })
    const withUndefined = renderHeader({
      title: 'Thông báo',
      showBack: true,
      onBack,
      actions: undefined,
    })

    expect(withoutActions.toJSON()).toEqual(withUndefined.toJSON())

    const rightCluster = withoutActions.root
      .findAllByType('View' as never)
      .find(node => node.props.className === 'flex-row items-center gap-2')
    expect(rightCluster).toBeDefined()
    expect(rightCluster?.children).toHaveLength(0)
  })

  it('renders actions at the end of the right-side button cluster', () => {
    const onSavePress = vi.fn()
    const renderer = renderHeader({
      title: 'Tìm kiếm đã lưu',
      showBack: true,
      showInfo: true,
      onInfoPress: vi.fn(),
      actions: createElement(
        'Pressable' as never,
        {
          accessibilityLabel: 'Lưu mới',
          onPress: onSavePress,
        } as never,
        createElement('Text' as never, null, 'Lưu mới')
      ),
    })

    const rightCluster = renderer.root
      .findAllByType('View' as never)
      .find(node => node.props.className === 'flex-row items-center gap-2')

    expect(rightCluster).toBeDefined()
    const pressables = rightCluster!.findAllByType('Pressable' as never)
    expect(pressables).toHaveLength(2)
    expect(pressables[0]?.props.accessibilityLabel).toBe('Quy định thu phí')
    expect(pressables[1]?.props.accessibilityLabel).toBe('Lưu mới')

    act(() => {
      pressables[1]?.props.onPress()
    })
    expect(onSavePress).toHaveBeenCalledTimes(1)
  })
})
