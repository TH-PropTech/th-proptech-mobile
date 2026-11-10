import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { ChatText } from './chat-text'

const openURL = vi.fn((_url: string) => Promise.resolve(true))

vi.mock('react-native', () => ({
  Linking: { openURL: (url: string): Promise<boolean> => openURL(url) },
  ScrollView: 'ScrollView',
  Text: 'Text',
  View: 'View',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function render(text: string): ReactTestRenderer {
  let renderer!: ReactTestRenderer
  act(() => {
    renderer = create(
      createElement(ChatText, { text, className: 'font-body text-fg' })
    )
  })
  return renderer
}

function texts(renderer: ReactTestRenderer): string[] {
  return renderer.root
    .findAll(node => (node.type as unknown) === 'Text')
    .map(node => node.props.children)
    .filter((child): child is string => typeof child === 'string')
}

describe('ChatText', () => {
  it('numbers steps 1..3 across nested bullets and blank lines', () => {
    const renderer = render('1. a\n   - con\n2. b\n\n3. c')
    const markers = texts(renderer).filter(t => /^\d+\. $/.test(t))
    expect(markers).toEqual(['1. ', '2. ', '3. '])
  })

  it('starts numbering at the list start', () => {
    expect(
      texts(render('3. ba\n4. bốn')).filter(t => /^\d+\. $/.test(t))
    ).toEqual(['3. ', '4. '])
  })

  it('renders tables in a horizontal scroll view and rules as a view', () => {
    const renderer = render('---\n| a | b |\n| --- | --- |\n| 1 | 2 |')
    const scroll = renderer.root.findAll(
      node => (node.type as unknown) === 'ScrollView'
    )
    expect(scroll).toHaveLength(1)
    expect(scroll[0]?.props.horizontal).toBe(true)
    expect(texts(renderer)).not.toContain('---')
  })

  it('opens http(s) links when pressed and survives a failed open', async () => {
    openURL.mockRejectedValueOnce(new Error('no handler'))
    const renderer = render('Xem [DVC](https://a.vn).')
    const link = renderer.root.find(
      node =>
        (node.type as unknown) === 'Text' && node.props.onPress !== undefined
    )
    await act(async () => {
      link.props.onPress()
      await Promise.resolve()
    })
    expect(openURL).toHaveBeenCalledWith('https://a.vn')
  })
})
