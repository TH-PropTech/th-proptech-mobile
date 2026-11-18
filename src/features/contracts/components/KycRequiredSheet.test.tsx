import { createElement } from 'react'
import { act, create, type ReactTestInstance } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { KycRequiredSheet } from './KycRequiredSheet'

const push = vi.fn()
vi.mock('expo-router', () => ({ router: { push: (to: string) => push(to) } }))
vi.mock('react-native', () => ({
  Modal: 'Modal',
  Pressable: 'Pressable',
  Text: 'Text',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/config/theme', () => ({
  themeColors: { primary: '#000', fg: '#000' },
}))
vi.mock('@/shared/ui/button', () => ({ Button: 'Button' }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function render(reasonCode: string | null) {
  let tree!: ReturnType<typeof create>
  act(() => {
    tree = create(createElement(KycRequiredSheet, { reasonCode }))
  })
  return tree
}

const buttons = (root: ReactTestInstance): ReactTestInstance[] =>
  root.findAllByType('Button' as never)

describe('KycRequiredSheet', () => {
  beforeEach(() => push.mockClear())

  it('renders nothing when eKYC is not what blocks signing', () => {
    expect(render('WRONG_STATE').toJSON()).toBeNull()
  })

  it('opens for an unverified account and sends them to the eKYC screen', () => {
    const tree = render('KYC_NOT_VERIFIED')
    expect(tree.root.findByType('Modal' as never).props.visible).toBe(true)
    act(() => buttons(tree.root)[0]?.props.onPress())
    expect(push).toHaveBeenCalledWith('/profile/kyc')
    expect(tree.root.findByType('Modal' as never).props.visible).toBe(false)
  })

  it('closes for now without leaving the screen', () => {
    const tree = render('KYC_NOT_VERIFIED')
    act(() => buttons(tree.root)[1]?.props.onPress())
    expect(push).not.toHaveBeenCalled()
    expect(tree.root.findByType('Modal' as never).props.visible).toBe(false)
  })
})
