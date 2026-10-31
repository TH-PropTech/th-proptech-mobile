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
  Text: 'Text',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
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
})
