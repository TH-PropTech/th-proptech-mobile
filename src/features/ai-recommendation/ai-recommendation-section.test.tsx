import { createElement, type ReactNode } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PersonalRecommendations } from '@/domain/types'
import { AIRecommendationSection } from './ai-recommendation-section'

const mocks = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  FlatList: ({
    data,
    renderItem,
  }: {
    data: unknown[]
    renderItem: (info: { item: unknown; index: number }) => ReactNode
  }): ReactNode =>
    createElement(
      'FlatList',
      null,
      data.map((item, index) => renderItem({ item, index }))
    ),
  Image: 'Image',
  Pressable: 'Pressable',
  Text: 'Text',
  View: 'View',
}))
vi.mock('expo-router', () => ({ router: { push: mocks.push } }))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const ITEM = {
  id: 'a',
  name: 'Căn A',
  district: 'Phường Bến Nghé, Thành phố Hồ Chí Minh',
  city: 'Thành phố Hồ Chí Minh',
  ward: 'Phường Bến Nghé',
  rent_price: 5_500_000,
  rooms: 2,
  reasons: ['Trong ngân sách', 'Đúng khu vực'],
}

function renderSection(
  authenticated: boolean,
  recommendations: PersonalRecommendations | null
): ReactTestInstance {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(
      createElement(AIRecommendationSection, {
        authenticated,
        recommendations,
        isLoading: false,
      })
    )
  })
  if (!renderer) throw new Error('not rendered')
  return renderer.root
}

function allText(root: ReactTestInstance): string {
  return root
    .findAllByType('Text' as never)
    .map(t => {
      const c = t.props.children as unknown
      return Array.isArray(c) ? c.join('') : String(c)
    })
    .join(' | ')
}

function pressByLabel(root: ReactTestInstance, label: string): void {
  const target = root
    .findAllByType('Pressable' as never)
    .find(p => p.props.accessibilityLabel === label)
  if (!target) throw new Error(`no pressable ${label}`)
  act(() => (target.props.onPress as () => void)())
}

describe('AIRecommendationSection [uc_search_apartment]', () => {
  beforeEach(() => mocks.push.mockClear())

  it('invites guests to log in', () => {
    const root = renderSection(false, null)
    expect(allText(root)).toContain('Đăng nhập để nhận gợi ý riêng')
    pressByLabel(root, 'Đăng nhập')
    expect(mocks.push).toHaveBeenCalledWith('/(auth)/login')
  })

  it('invites users without saved needs to add them', () => {
    const root = renderSection(true, {
      hasNeeds: false,
      relaxed: false,
      items: [],
    })
    expect(allText(root)).toContain('Cho chúng tôi biết nhu cầu thuê nhà')
    pressByLabel(root, 'Thêm nhu cầu')
    expect(mocks.push).toHaveBeenCalledWith('/profile/rental-needs')
  })

  it('shows cards without rank or score when there are results', () => {
    const root = renderSection(true, {
      hasNeeds: true,
      relaxed: false,
      items: [ITEM],
    })
    const text = allText(root)
    expect(text).toContain('Gợi ý cho bạn')
    expect(text).toContain('Dựa trên nhu cầu bạn đã lưu')
    expect(text).toContain('Phù hợp với bạn')
    expect(text).toContain('Trong ngân sách')
    expect(text).toContain('Chỉnh nhu cầu')
    expect(text).not.toMatch(/%|TOP|\bAI\b/)
  })

  it('shows the relaxed subtitle', () => {
    const root = renderSection(true, {
      hasNeeds: true,
      relaxed: true,
      items: [ITEM],
    })
    expect(allText(root)).toContain('Gần với nhu cầu của bạn')
  })

  it('renders nothing when recommendations failed to load', () => {
    let renderer: ReactTestRenderer | undefined
    act(() => {
      renderer = create(
        createElement(AIRecommendationSection, {
          authenticated: true,
          recommendations: null,
          isLoading: false,
        })
      )
    })
    expect(renderer?.toJSON()).toBeNull()
  })

  it('shows an empty message with the edit link when nothing matches', () => {
    const root = renderSection(true, {
      hasNeeds: true,
      relaxed: true,
      items: [],
    })
    const text = allText(root)
    expect(text).toContain('Chưa có căn hộ phù hợp')
    expect(text).toContain('Chỉnh nhu cầu')
  })
})
