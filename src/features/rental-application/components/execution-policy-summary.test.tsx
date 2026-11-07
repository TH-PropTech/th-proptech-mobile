import { createElement } from 'react'
import { act, create, type ReactTestInstance } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { ExecutionPolicySummary } from './execution-policy-summary'

vi.mock('react-native', () => ({ Text: 'Text', View: 'View' }))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/config/theme', () => ({ themeColors: { primary: '#000' } }))
vi.mock('@/shared/api/api-client', () => ({ apiClient: {} }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function collectText(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(child => collectText(child)).join(' ')
}

function renderText(
  policy: Parameters<typeof ExecutionPolicySummary>[0]['policy']
): string {
  let renderer!: ReturnType<typeof create>
  act(() => {
    renderer = create(createElement(ExecutionPolicySummary, { policy }))
  })
  return collectText(renderer.root)
}

describe('ExecutionPolicySummary', () => {
  it('shows a Vietnamese title and label without codes or hashes', () => {
    const text = renderText({
      policyId: 'sign-first',
      version: 1,
      strategy: 'SIGN_FIRST',
      contentHash:
        '73397f0a1b2c3d4e5f60718293a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2',
    })

    expect(text).toContain('Thứ tự ký và đặt cọc')
    expect(text).toContain('Ký trước, cọc sau')
    expect(text).not.toContain('Policy')
    expect(text).not.toContain('Hash')
    expect(text).not.toContain('73397f')
    expect(text).not.toMatch(/[A-Z]{3,}(_[A-Z0-9]+){1,}/)
    expect(text).not.toContain('sign-first')
  })

  it('falls back to the published configuration copy when no policy is selected', () => {
    expect(renderText(null)).toContain('Theo cấu hình đã công bố của gói thuê')
  })
})
