import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SafetyReportsScreen } from './safety-reports-screen'

const mocks = vi.hoisted(() => ({
  getMySafetyReportsMobile: vi.fn(),
  showToast: vi.fn(),
}))

vi.mock('../../features/safety-reports/api/safety-report-api', () => ({
  getMySafetyReportsMobile: mocks.getMySafetyReportsMobile,
}))
vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({ showToast: mocks.showToast }),
}))
vi.mock('@/shared/ui/screen', () => ({
  Screen: ({
    children,
    ...props
  }: {
    children: ReactNode
    scroll?: boolean
    padded?: boolean
  }) => createElement('Screen', props, children),
}))
vi.mock('@/shared/ui/app-header', () => ({ AppHeader: 'AppHeader' }))
vi.mock('@/shared/ui/badge', () => ({ Badge: 'Badge' }))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  FlatList: 'FlatList',
  RefreshControl: 'RefreshControl',
  Text: 'Text',
  View: 'View',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('SafetyReportsScreen', () => {
  beforeEach(() => {
    mocks.getMySafetyReportsMobile.mockReset()
    mocks.showToast.mockReset()
    mocks.getMySafetyReportsMobile.mockResolvedValue({ items: [] })
  })

  it('renders Screen without padding and wraps AppHeader in px-5 with showBack', async () => {
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(createElement(SafetyReportsScreen))
    })

    const screen = renderer.root.findByType('Screen' as never)
    expect(screen.props.scroll).toBe(false)
    expect(screen.props.padded).toBe(false)

    const headerWrapper = renderer.root
      .findAllByType('View' as never)
      .find(node => node.props.className?.includes('px-5'))
    expect(headerWrapper).toBeDefined()

    const header = headerWrapper!.findByType('AppHeader' as never)
    expect(header.props.title).toBe('Báo cáo an toàn')
    expect(header.props.showBack).toBe(true)
  })
})
