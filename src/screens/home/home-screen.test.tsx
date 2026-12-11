import { createElement, type ReactNode } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { HomeScreen } from './home-screen'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  refreshUnreadCount: vi.fn().mockResolvedValue(undefined),
  syncKycStatus: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('react-native', () => ({
  Alert: { alert: vi.fn() },
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  View: 'View',
}))
vi.mock('expo-secure-store', () => ({
  getItemAsync: vi.fn().mockResolvedValue(null),
  deleteItemAsync: vi.fn().mockResolvedValue(undefined),
}))
vi.mock('expo-router', () => ({ router: { push: mocks.push } }))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/ui/screen', () => ({
  Screen: ({ children }: { children: ReactNode }) =>
    createElement('Screen', null, children),
}))
vi.mock('@/shared/ui/app-header', () => ({ AppHeader: 'AppHeader' }))
vi.mock('@/features/home/stats-strip', () => ({ StatsStrip: 'StatsStrip' }))
vi.mock('@/features/home/platform-features', () => ({
  PlatformFeatures: 'PlatformFeatures',
}))
vi.mock('@/features/home/rental-steps', () => ({
  RentalSteps: 'RentalSteps',
}))
vi.mock('@/features/home/trust-reasons', () => ({
  TrustReasons: 'TrustReasons',
}))
vi.mock('@/features/home/testimonials-slider', () => ({
  TestimonialsSlider: 'TestimonialsSlider',
}))
vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({
    user: null,
    authenticated: false,
    unreadCount: 0,
    refreshUnreadCount: mocks.refreshUnreadCount,
  }),
}))
vi.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: () => undefined,
}))
vi.mock('@/hooks/use-sync-kyc-status', () => ({
  useSyncKycStatus: () => mocks.syncKycStatus,
}))
vi.mock('@/features/ai-recommendation', () => ({
  RecommendationModal: 'RecommendationModal',
  AIRecommendationSection: 'AIRecommendationSection',
  useRecommendation: () => ({}),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function renderHome(): ReactTestInstance {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(createElement(HomeScreen))
  })
  if (!renderer) throw new Error('HomeScreen did not render')
  return renderer.root
}

function getTextStrings(node: ReactTestInstance): string[] {
  return node.findAllByType('Text' as never).map(t => String(t.props.children))
}

describe('HomeScreen quick-action cards', () => {
  beforeEach(() => {
    mocks.push.mockClear()
  })

  it('shows complete title and distinct subtitle on the 4th card and navigates to journey', () => {
    const root = renderHome()
    const pressables = root.findAllByType('Pressable' as never)
    const fourthCard = pressables.find(p =>
      getTextStrings(p).includes('Hợp đồng & hóa đơn')
    )

    expect(fourthCard).toBeDefined()
    const cardTexts = getTextStrings(fourthCard!)
    const title = cardTexts[0]
    const subtitle = cardTexts[1]

    expect(title).toBe('Hợp đồng & hóa đơn')
    expect(subtitle).toBe('Đã lưu trữ an toàn')
    expect(subtitle).not.toBe(title)

    act(() => {
      fourthCard!.props.onPress()
    })
    expect(mocks.push).toHaveBeenCalledWith('/(tabs)/journey')
  })
})
