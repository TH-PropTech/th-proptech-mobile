import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { ChoiceChip } from './choice-chip'

vi.mock('react-native', () => ({
  Pressable: 'Pressable',
  Text: 'Text',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('ChoiceChip', () => {
  it('keeps min-h-11 and no hitSlop by default', () => {
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(
        createElement(ChoiceChip, {
          label: 'TP.HCM',
          selected: false,
          onPress: vi.fn(),
        })
      )
    })

    const pressable = renderer.root.findByType('Pressable' as never)
    expect(pressable.props.className).toContain('min-h-11')
    expect(pressable.props.className).toContain('px-4')
    expect(pressable.props.hitSlop).toBeUndefined()
  })

  it('uses compact height and vertical hitSlop when size is sm', () => {
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(
        createElement(ChoiceChip, {
          label: 'Còn trống',
          selected: true,
          onPress: vi.fn(),
          size: 'sm',
        })
      )
    })

    const pressable = renderer.root.findByType('Pressable' as never)
    expect(pressable.props.className).toContain('min-h-8')
    expect(pressable.props.className).toContain('px-3')
    expect(pressable.props.hitSlop).toEqual({ top: 6, bottom: 6 })
  })
})
