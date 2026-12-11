import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { ContractGuideSheet } from './ContractGuideSheet'

vi.mock('react-native', () => ({
  Modal: 'Modal',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function renderGuide(props?: { variant?: 'text' | 'icon' }): ReactTestRenderer {
  let tree!: ReactTestRenderer
  act(() => {
    tree = create(createElement(ContractGuideSheet, props))
  })
  return tree
}

describe('ContractGuideSheet', () => {
  it('renders text variant by default with information-circle-outline icon', () => {
    const tree = renderGuide()
    const button = tree.root.find(
      node =>
        String(node.type) === 'Pressable' &&
        node.props.accessibilityLabel ===
          'Hướng dẫn các trường hợp của hợp đồng'
    )
    const icon = button.findByType('Ionicons' as never)
    expect(icon.props.name).toBe('information-circle-outline')
  })

  it('renders icon variant with help-circle-outline and keeps accessibilityLabel', () => {
    const tree = renderGuide({ variant: 'icon' })
    const button = tree.root.find(
      node =>
        String(node.type) === 'Pressable' &&
        node.props.accessibilityLabel ===
          'Hướng dẫn các trường hợp của hợp đồng'
    )
    const icon = button.findByType('Ionicons' as never)
    expect(icon.props.name).toBe('help-circle-outline')
  })
})
