import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { ProfileHeader } from './profile-header'

vi.mock('react-native', () => ({
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Platform: { OS: 'ios' },
  Text: 'Text',
  View: 'View',
  Modal: 'Modal',
  Pressable: 'Pressable',
  TextInput: 'TextInput',
  ActivityIndicator: 'ActivityIndicator',
  Alert: { alert: vi.fn() },
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    patch: vi.fn().mockResolvedValue({}),
  },
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(c => textOf(c)).join(' ')
}

function render(isKycVerified: boolean): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(
      createElement(ProfileHeader, {
        isKycVerified,
        userName: 'Ngô Nhựt Huy',
        userEmail: 'huy@example.com',
      })
    )
  })
  if (!renderer) throw new Error('render failed')
  return renderer
}

describe('ProfileHeader', () => {
  it('shows identity without the fake credit score or PayOS linking', () => {
    const text = textOf(render(true).root)
    expect(text).toContain('Ngô Nhựt Huy')
    expect(text).toContain('huy@example.com')
    expect(text).not.toMatch(/credit|780|820|Vàng|Kim Cương|PayOS/i)
  })

  it('shows initials and the verified badge when KYC is done', () => {
    const text = textOf(render(true).root)
    expect(text).toContain('NN')
    expect(text).toContain('ĐÃ XÁC MINH DANH TÍNH')
    expect(text).not.toContain('Yêu cầu xác minh')
  })

  it('prompts verification when KYC is missing', () => {
    const text = textOf(render(false).root)
    expect(text).toContain('CHƯA XÁC MINH DANH TÍNH')
    expect(text).toContain(
      'Vui lòng xác minh danh tính CCCD để kích hoạt chữ ký số.'
    )
  })

  it('has a labelled "Sửa hồ sơ" button at least 44px tall', () => {
    const root = render(true).root
    const button = root.findByProps({ accessibilityLabel: 'Sửa hồ sơ cá nhân' })
    expect(button.props.accessibilityRole).toBe('button')
    expect(button.props.className).toContain('min-h-11')
    expect(textOf(button)).toContain('Sửa hồ sơ')
  })

  it('does not mount the edit form until the button is pressed, then shows the contract-name note', () => {
    const renderer = render(true)
    expect(textOf(renderer.root)).not.toContain('Không thể thay đổi')
    act(() => {
      renderer.root
        .findByProps({ accessibilityLabel: 'Sửa hồ sơ cá nhân' })
        .props.onPress()
    })
    const text = textOf(renderer.root)
    expect(text).toContain('Không thể thay đổi')
    expect(text).toContain('Họ tên trên hợp đồng lấy theo CCCD đã xác minh.')
  })
})
