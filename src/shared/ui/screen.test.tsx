import { act, create } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { Screen } from './screen'

vi.mock('react-native', () => ({ View: 'View' }))
vi.mock('nativewind', () => ({ cssInterop: vi.fn() }))
vi.mock('react-native-safe-area-context', () => ({
  SafeAreaView: 'SafeAreaView',
  useSafeAreaInsets: () => ({ top: 0, bottom: 10, left: 0, right: 0 }),
}))
vi.mock('./topo-pattern', () => ({ TopoPattern: 'TopoPattern' }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('Screen (scroll variant)', () => {
  it('passes the mapped content style to the keyboard-aware scroll view', () => {
    let tree!: ReturnType<typeof create>
    act(() => {
      tree = create(<Screen contentClassName="gap-4">x</Screen>)
    })
    const scroll = tree.root.findByType('KeyboardAwareScrollView' as never)
    expect(scroll.props.bottomOffset).toBe(16)
    expect(scroll.props.keyboardShouldPersistTaps).toBe('handled')
    expect(scroll.props.contentContainerClassName).toContain('px-5')
    expect(scroll.props.contentContainerClassName).toContain('gap-4')
    expect(scroll.props.contentContainerStyle).toEqual({ paddingBottom: 40 })
  })
})
