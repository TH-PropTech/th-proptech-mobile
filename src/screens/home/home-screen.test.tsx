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
  useMyRecommendations: vi.fn(() => ({
    recommendations: { hasNeeds: true, relaxed: false, items: [] },
    isLoading: false,
    refetch: vi.fn().mockResolvedValue(undefined),
  })),
  appState: {
    user: null as { fullName: string; kycStatus: string } | null,
    authenticated: false,
    unreadCount: 0,
  },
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
vi.mock('@/shared/ui/choice-chip', () => ({
  ChoiceChip: ({ label, onPress }: { label: string; onPress: () => void }) =>
    createElement('Pressable', { onPress }, createElement('Text', null, label)),
}))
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
    ...mocks.appState,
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
  AIRecommendationSection: 'AIRecommendationSection',
  useMyRecommendations: mocks.useMyRecommendations,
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
    mocks.appState.user = null
    mocks.appState.authenticated = false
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

describe('HomeScreen hero card enhancements', () => {
  beforeEach(() => {
    mocks.push.mockClear()
    mocks.appState.user = null
    mocks.appState.authenticated = false
  })

  it('navigates to explore with showFilters=1 when tapping the hero filter button', () => {
    const root = renderHome()
    const filterBtn = root
      .findAllByType('Pressable' as never)
      .find(p => p.props.accessibilityLabel === 'Mở bộ lọc căn hộ')

    expect(filterBtn).toBeDefined()
    act(() => {
      filterBtn!.props.onPress()
    })
    expect(mocks.push).toHaveBeenCalledWith({
      pathname: '/(tabs)/explore',
      params: { showFilters: '1' },
    })
  })

  it('navigates to explore with preset params when tapping hero quick-filter chips', () => {
    const root = renderHome()
    const pressables = root.findAllByType('Pressable' as never)

    const priceChip = pressables.find(p =>
      getTextStrings(p).includes('Dưới 15tr')
    )
    const bedsChip = pressables.find(p => getTextStrings(p).includes('2 PN'))

    expect(priceChip).toBeDefined()
    expect(bedsChip).toBeDefined()

    act(() => {
      priceChip!.props.onPress()
    })
    expect(mocks.push).toHaveBeenCalledWith({
      pathname: '/(tabs)/explore',
      params: { maxPrice: '15' },
    })

    act(() => {
      bedsChip!.props.onPress()
    })
    expect(mocks.push).toHaveBeenCalledWith({
      pathname: '/(tabs)/explore',
      params: { beds: '2' },
    })
  })

  it('renders concise verified KYC badge and single-line truncated name for authenticated user', () => {
    mocks.appState.authenticated = true
    mocks.appState.user = {
      fullName: 'Nguyễn Thị Thanh Thảo',
      kycStatus: 'verified',
    }

    const root = renderHome()
    const nameText = root
      .findAllByType('Text' as never)
      .find(t => t.props.children === 'Nguyễn Thị Thanh Thảo')
    expect(nameText).toBeDefined()
    expect(nameText!.props.numberOfLines).toBe(1)

    const badge = root
      .findAllByType('Pressable' as never)
      .find(p => getTextStrings(p).includes('Đã xác minh'))
    expect(badge).toBeDefined()
    expect(badge!.props.hitSlop).toBe(8)
  })

  describe('HomeScreen recommendations [uc_search_apartment]', () => {
    beforeEach(() => {
      mocks.appState.user = { fullName: 'Nguyễn Văn A', kycStatus: 'verified' }
      mocks.appState.authenticated = true
      mocks.useMyRecommendations.mockClear()
    })

    it('feeds the section from saved-needs recommendations', () => {
      const root = renderHome()
      expect(mocks.useMyRecommendations).toHaveBeenCalledWith(true)
      const section = root.findByType('AIRecommendationSection' as never)
      expect(section.props.authenticated).toBe(true)
      expect(section.props.recommendations).toEqual({
        hasNeeds: true,
        relaxed: false,
        items: [],
      })
    })

    it('has no survey banner or survey modal', () => {
      const root = renderHome()
      expect(root.findAllByType('RecommendationModal' as never)).toHaveLength(0)
      const texts = getTextStrings(root).join(' ')
      expect(texts).not.toMatch(/Khảo sát ngay|Gợi ý bằng AI|phù hợp bằng AI/)
    })
  })
})
