import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { RentalNeedsScreen } from './rental-needs-screen'

const mocks = vi.hoisted(() => ({
  app: { authenticated: true, initializing: false },
}))

vi.mock('react-native', () => ({ Text: 'Text', View: 'View' }))
vi.mock('expo-router', () => ({ Redirect: 'Redirect' }))
vi.mock('@/hooks/use-app', () => ({
  useApp: (): typeof mocks.app => mocks.app,
}))
vi.mock('@/shared/ui/screen', () => ({
  Screen: ({ children }: { children: ReactNode }): ReactNode =>
    createElement('Screen', null, children),
}))
vi.mock('@/shared/ui/app-header', () => ({ AppHeader: 'AppHeader' }))
vi.mock('@/features/ai-recommendation', () => ({
  RentalNeedsForm: 'RentalNeedsForm',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function render(): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(createElement(RentalNeedsScreen))
  })
  if (!renderer) throw new Error('not rendered')
  return renderer
}

describe('RentalNeedsScreen [uc_search_apartment]', () => {
  it('renders the rental needs form for signed-in users', () => {
    mocks.app = { authenticated: true, initializing: false }
    const root = render().root
    expect(root.findAllByType('RentalNeedsForm' as never)).toHaveLength(1)
    expect(root.findByType('AppHeader' as never).props.title).toBe(
      'Nhu cầu thuê nhà'
    )
  })

  it('redirects guests to login', () => {
    mocks.app = { authenticated: false, initializing: false }
    const root = render().root
    expect(root.findByType('Redirect' as never).props.href).toBe(
      '/(auth)/login'
    )
  })
})
