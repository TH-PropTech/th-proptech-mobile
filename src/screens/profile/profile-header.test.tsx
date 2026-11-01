import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { ProfileHeader, isValidVietnamPhone } from './profile-header'

vi.mock('react-native', () => ({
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
    expect(text).toContain('KYC ĐÃ XÁC MINH')
    expect(text).not.toContain('Yêu cầu xác minh')
  })

  it('prompts verification when KYC is missing', () => {
    const text = textOf(render(false).root)
    expect(text).toContain('CHƯA XÁC MINH KYC')
    expect(text).toContain('Yêu cầu xác minh danh tính')
  })

  it('validates Vietnamese phone numbers correctly', () => {
    // Valid phone numbers
    expect(isValidVietnamPhone('0901234567')).toBe(true)
    expect(isValidVietnamPhone('0398765432')).toBe(true)
    expect(isValidVietnamPhone('0771234567')).toBe(true)
    expect(isValidVietnamPhone('0888123456')).toBe(true)
    expect(isValidVietnamPhone('0561234567')).toBe(true)
    expect(isValidVietnamPhone('+84901234567')).toBe(true)
    expect(isValidVietnamPhone('')).toBe(true) // optional

    // Invalid phone numbers
    expect(isValidVietnamPhone('123')).toBe(false)
    expect(isValidVietnamPhone('0123456789')).toBe(false) // 01 is old 11-digit prefix
    expect(isValidVietnamPhone('0281234567')).toBe(false) // landline
    expect(isValidVietnamPhone('abcd123456')).toBe(false)
  })

  it('provides an edit profile option with readonly email note', () => {
    const text = textOf(render(true).root)
    expect(text).toContain('Chỉnh sửa')
    expect(text).toContain('Không thể thay đổi')
  })
})
