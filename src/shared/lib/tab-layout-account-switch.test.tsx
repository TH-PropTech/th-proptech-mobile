import { createElement, useEffect } from 'react'
import { act, create } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import TabLayout from '../../../app/(tabs)/_layout'

const { mounts, appState } = vi.hoisted(() => ({
  mounts: { count: 0 },
  appState: { user: { id: 'user-a' } as { id?: string } },
}))

vi.mock('react-native', () => ({
  LayoutAnimation: { configureNext: vi.fn(), Presets: { easeInEaseOut: {} } },
  Pressable: 'Pressable',
  Text: 'Text',
  View: 'View',
}))
vi.mock('expo-router', () => {
  function Tabs(): null {
    // Counts how often the whole tab tree is created from scratch.
    useEffect(() => {
      mounts.count += 1
    }, [])
    return null
  }
  function TabsScreen(): null {
    return null
  }
  Tabs.Screen = TabsScreen
  return { Tabs, usePathname: () => '/', router: { push: vi.fn() } }
})
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('expo-haptics', () => ({ selectionAsync: vi.fn() }))
vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, top: 0, left: 0, right: 0 }),
}))
vi.mock('@/screens/assistant/assistant-fab', () => ({
  AssistantFab: 'AssistantFab',
}))
vi.mock('@/hooks/use-app', () => ({ useApp: () => appState }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('TabLayout account switch', () => {
  beforeEach(() => {
    mounts.count = 0
    appState.user = { id: 'user-a' }
  })

  it('rebuilds the tab screens when another account signs in', () => {
    let renderer!: ReturnType<typeof create>
    act(() => {
      renderer = create(createElement(TabLayout))
    })
    expect(mounts.count).toBe(1)

    appState.user = { id: 'user-b' }
    act(() => renderer.update(createElement(TabLayout)))

    expect(mounts.count).toBe(2)
  })

  it('keeps the tab screens when the same account is only updated', () => {
    let renderer!: ReturnType<typeof create>
    act(() => {
      renderer = create(createElement(TabLayout))
    })

    appState.user = { id: 'user-a' }
    act(() => renderer.update(createElement(TabLayout)))

    expect(mounts.count).toBe(1)
  })
})
