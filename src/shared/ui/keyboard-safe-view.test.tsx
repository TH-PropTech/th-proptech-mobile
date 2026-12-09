import { act, create } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { KeyboardSafeView } from './keyboard-safe-view'

vi.mock('react-native', () => ({ View: 'View' }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('KeyboardSafeView', () => {
  it('puts className on the inner View, never on the keyboard view', () => {
    let tree!: ReturnType<typeof create>
    act(() => {
      tree = create(<KeyboardSafeView className="bg-red">x</KeyboardSafeView>)
    })
    const kav = tree.root.findByType('KeyboardAvoidingView' as never)
    expect(kav.props.className).toBeUndefined()
    expect(kav.props.style).toEqual({ flex: 1 })
    expect(kav.props.behavior).toBe('padding')
    expect(tree.root.findByType('View' as never).props.className).toBe('bg-red')
  })
})
