import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MoveInDatePicker } from './MoveInDatePicker'

vi.mock('react-native', () => ({
  Text: 'Text',
  Pressable: 'Pressable',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/config/theme', () => ({
  themeColors: { primary: '#000', muted: '#888', fg: '#111' },
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function render(
  value: string,
  onChange: (iso: string) => void
): ReactTestRenderer {
  let renderer!: ReactTestRenderer
  act(() => {
    renderer = create(
      createElement(MoveInDatePicker, {
        label: 'Ngày dự kiến chuyển vào',
        value,
        onChange,
      })
    )
  })
  return renderer
}

function press(renderer: ReactTestRenderer, label: string): void {
  const node = renderer.root
    .findAllByType('Pressable' as never)
    .find(item => item.props.accessibilityLabel === label)
  if (!node) throw new Error(`no pressable labelled "${label}"`)
  act(() => {
    ;(node.props.onPress as () => void)()
  })
}

function hasLabel(renderer: ReactTestRenderer, label: string): boolean {
  return renderer.root
    .findAllByType('Pressable' as never)
    .some(item => item.props.accessibilityLabel === label)
}

describe('MoveInDatePicker', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 17, 19, 45))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows a placeholder, then the chosen date as dd/mm/yyyy', () => {
    const empty = render('', vi.fn())
    expect(JSON.stringify(empty.toJSON())).toContain('Chọn ngày chuyển vào')
    const filled = render('2026-11-20', vi.fn())
    expect(JSON.stringify(filled.toJSON())).toContain('20/11/2026')
  })

  it('opens the calendar and returns the tapped day as an iso date', () => {
    const onChange = vi.fn()
    const renderer = render('', onChange)
    press(renderer, 'Ngày dự kiến chuyển vào: chưa chọn')
    press(renderer, 'Ngày 25/11/2026')
    expect(onChange).toHaveBeenCalledWith('2026-11-25')
  })

  it('disables days before today and the previous-month button', () => {
    const renderer = render('', vi.fn())
    press(renderer, 'Ngày dự kiến chuyển vào: chưa chọn')
    const yesterday = renderer.root
      .findAllByType('Pressable' as never)
      .find(item => item.props.accessibilityLabel === 'Ngày 16/11/2026')
    const today = renderer.root
      .findAllByType('Pressable' as never)
      .find(item => item.props.accessibilityLabel === 'Ngày 17/11/2026')
    const previous = renderer.root
      .findAllByType('Pressable' as never)
      .find(item => item.props.accessibilityLabel === 'Tháng trước')
    expect(yesterday?.props.disabled).toBe(true)
    expect(today?.props.disabled).toBe(false)
    expect(previous?.props.disabled).toBe(true)
  })

  it('moves to the next month and picks a day there', () => {
    const onChange = vi.fn()
    const renderer = render('', onChange)
    press(renderer, 'Ngày dự kiến chuyển vào: chưa chọn')
    press(renderer, 'Tháng sau')
    expect(hasLabel(renderer, 'Ngày 05/12/2026')).toBe(true)
    press(renderer, 'Ngày 05/12/2026')
    expect(onChange).toHaveBeenCalledWith('2026-12-05')
  })

  it('quick pick +1 tuần returns the date seven days ahead', () => {
    const onChange = vi.fn()
    const renderer = render('', onChange)
    press(renderer, 'Chọn ngày chuyển vào: +1 tuần')
    expect(onChange).toHaveBeenCalledWith('2026-11-24')
  })
})
