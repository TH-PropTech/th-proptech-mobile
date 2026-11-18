import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { TermsConsentCheckbox } from './terms-consent-checkbox'

const openURL = vi.fn()
vi.mock('react-native', () => ({
  Text: 'Text',
  Pressable: 'Pressable',
  View: 'View',
  Linking: { openURL: (url: string) => openURL(url) },
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/config/theme', () => ({ themeColors: { primary: '#000' } }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const terms = {
  key: 'rental-service-terms',
  version: 3,
  hash: '7a3f7774aa85f6fd652f1a1a43dda8d14270c13ee5fb8eae06f92c39828c9434',
  url: 'https://example.test/terms/v3',
}

function render(
  props: Parameters<typeof TermsConsentCheckbox>[0]
): ReactTestRenderer {
  let renderer!: ReactTestRenderer
  act(() => {
    renderer = create(createElement(TermsConsentCheckbox, props))
  })
  return renderer
}

function textOf(renderer: ReactTestRenderer): string {
  return renderer.root
    .findAllByType('Text' as never)
    .map(node => node.children.join(''))
    .join(' ')
}

describe('TermsConsentCheckbox', () => {
  it('renders the versioned consent label without key or hash', () => {
    const renderer = render({ terms, checked: false, onToggle: vi.fn() })
    const text = textOf(renderer)

    expect(text).toContain('Điều khoản dịch vụ thuê')
    expect(text).toContain('phiên bản 3')
    expect(text).not.toContain('rental-service-terms')
    expect(text).not.toContain(terms.hash)
  })

  it('reports the checked state and toggles on press', (): void => {
    const onToggle = vi.fn()
    const renderer = render({ terms, checked: true, onToggle })
    const checkbox = renderer.root.findByProps({
      accessibilityRole: 'checkbox',
    })

    expect(checkbox.props.accessibilityState).toEqual({ checked: true })
    act(() => checkbox.props.onPress())
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('opens the terms document from the link', () => {
    const renderer = render({ terms, checked: false, onToggle: vi.fn() })
    const link = renderer.root.findByProps({ accessibilityRole: 'link' })

    act(() => link.props.onPress())
    expect(openURL).toHaveBeenCalledWith(terms.url)
  })

  it('tells the user instead of failing silently when the url is a bare web path', async () => {
    const renderer = render({
      terms: { ...terms, url: '/terms' },
      checked: false,
      onToggle: vi.fn(),
    })
    openURL.mockClear()
    const link = renderer.root.findByProps({ accessibilityRole: 'link' })

    await act(async () => {
      await link.props.onPress()
    })

    expect(openURL).not.toHaveBeenCalled()
    expect(textOf(renderer)).toContain('Không mở được trang điều khoản')
  })

  it('hides the link when the terms have no url', () => {
    const renderer = render({
      terms: { ...terms, url: '' },
      checked: false,
      onToggle: vi.fn(),
    })

    expect(
      renderer.root.findAllByProps({ accessibilityRole: 'link' })
    ).toHaveLength(0)
  })
})
