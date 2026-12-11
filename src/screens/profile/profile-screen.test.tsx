import { createElement, type ReactNode } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProfileScreen } from './profile-screen'
import { PROFILE_FEATURE_LINKS } from './profile-feature-links'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  setActiveTab: vi.fn(),
  retry: vi.fn().mockResolvedValue(undefined),
  handleSignOut: vi.fn(),
  handleRoleChange: vi.fn(),
  handleToggleLogExpand: vi.fn(),
  handleRevokeSession: vi.fn(),
  handleToggleNotifChannel: vi.fn(),
  syncKycStatus: vi.fn().mockResolvedValue(undefined),
  role: 'tenant' as 'tenant' | 'landlord',
}))

vi.mock('react-native', () => ({
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  View: 'View',
  ActivityIndicator: 'ActivityIndicator',
}))

vi.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}))

vi.mock('expo-router', () => ({
  router: {
    push: mocks.push,
  },
}))

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

vi.mock('@/shared/ui/screen', () => ({
  Screen: ({ children }: { children: ReactNode }) =>
    createElement('Screen', null, children),
}))

vi.mock('@/shared/ui/button', () => ({
  Button: ({ children }: { children: ReactNode }) =>
    createElement('Button', null, children),
}))

vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({
    signOut: vi.fn(),
    user: {
      id: 'u1',
      fullName: 'Ngô Nhựt Huy',
      email: 'huy@example.com',
      phone: '0912345678',
      role: mocks.role,
      roles: ['tenant'],
      kycStatus: 'verified',
    },
  }),
}))

vi.mock('@/domain/role', () => ({
  canSwitchRole: () => false,
}))

vi.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: () => undefined,
}))

vi.mock('@/hooks/use-sync-kyc-status', () => ({
  useSyncKycStatus: () => mocks.syncKycStatus,
}))

vi.mock('@/shared/config/theme', () => ({
  themeColors: {
    primary: '#C65A3A',
    fg: '#1F1B18',
  },
}))

vi.mock('@/features/wallet/components/LandlordWalletCard', () => ({
  LandlordWalletCard: () => createElement('LandlordWalletCard'),
}))

vi.mock('./profile-header', () => ({
  ProfileHeader: () => createElement('ProfileHeader'),
}))

vi.mock('./tab-progress', () => ({
  TabProgress: () => createElement('TabProgress'),
}))

vi.mock('./tab-bills', () => ({
  TabBills: () => createElement('TabBills'),
}))

vi.mock('./tab-blockchain', () => ({
  TabBlockchain: () => createElement('TabBlockchain'),
}))

vi.mock('./tab-security', () => ({
  TabSecurity: () => createElement('TabSecurity'),
}))

vi.mock('./tab-handbook', () => ({
  TabHandbook: () => createElement('TabHandbook'),
}))

vi.mock('./use-profile-state', () => ({
  useProfileState: () => ({
    role: mocks.role,
    activeTab: 'progress',
    setActiveTab: mocks.setActiveTab,
    isKycVerified: true,
    status: 'ready',
    errorMessage: '',
    retry: mocks.retry,
    handleSignOut: mocks.handleSignOut,
    handleRoleChange: mocks.handleRoleChange,
    bills: [],
    firstMonthPaid: false,
    activeContract: null,
    blockchainLogs: [],
    expandedLogId: null,
    handleToggleLogExpand: mocks.handleToggleLogExpand,
    activeSessions: [],
    setActiveSessions: vi.fn(),
    notifChannels: [],
    setNotifChannels: vi.fn(),
    handleRevokeSession: mocks.handleRevokeSession,
    handleToggleNotifChannel: mocks.handleToggleNotifChannel,
  }),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(c => textOf(c)).join(' ')
}

function renderScreen(): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined
  act(() => {
    renderer = create(createElement(ProfileScreen))
  })
  if (!renderer) throw new Error('render failed')
  return renderer
}

describe('ProfileScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.role = 'tenant'
  })

  describe('Tiện ích thuê nhà shortcuts', () => {
    it('renders 3 shortcuts in one equal-width row without descriptions', () => {
      const root = renderScreen().root
      const titleNode = root.find(
        node =>
          String(node.type) === 'Text' && textOf(node) === 'Tiện ích thuê nhà'
      )
      const section = titleNode.parent
      expect(section).toBeTruthy()
      if (!section) throw new Error('Expected section parent')

      const row = section.find(
        node =>
          String(node.type) === 'View' &&
          typeof node.props.className === 'string' &&
          node.props.className.includes('flex-row')
      )
      expect(row.props.className).toContain('gap-2')
      expect(row.props.className).not.toContain('flex-wrap')

      const shortcutButtons = row.findAll(
        node =>
          String(node.type) === 'Pressable' &&
          node.props.accessibilityRole === 'button'
      )
      expect(shortcutButtons).toHaveLength(3)

      const fullText = textOf(row)
      PROFILE_FEATURE_LINKS.forEach((feature, index) => {
        const button = shortcutButtons[index]
        if (!button) throw new Error(`Missing shortcut button at ${index}`)
        expect(button.props.className).toContain('flex-1')
        expect(button.props.className).not.toContain('w-[47%]')
        expect(button.props.accessibilityHint).toBe(feature.description)
        expect(textOf(button)).toContain(feature.label)
        expect(fullText).not.toContain(feature.description)

        act(() => {
          button.props.onPress()
        })
        expect(mocks.push).toHaveBeenCalledWith(feature.href)
      })
    })
  })

  describe('Profile tab bar', () => {
    it('renders 5 tabs in order in a non-scrolling flex-row without chevron-forward', () => {
      const root = renderScreen().root
      const tabs = root.findAll(
        node =>
          String(node.type) === 'Pressable' &&
          node.props.accessibilityRole === 'tab'
      )
      expect(tabs).toHaveLength(5)
      expect(tabs.map(t => textOf(t).trim())).toEqual([
        'Tiến trình',
        'Cẩm nang',
        'Hóa đơn',
        'Nhật ký',
        'Bảo mật',
      ])

      const firstTab = tabs[0]
      if (!firstTab) throw new Error('Expected first tab')
      const tabBar = firstTab.parent
      expect(tabBar?.type).toBe('View')
      expect(tabBar?.props.className).toContain('flex-row')
      if (!tabBar) throw new Error('Expected tabBar parent')

      const horizontalScrolls = root.findAll(
        node =>
          String(node.type) === 'ScrollView' && node.props.horizontal === true
      )
      expect(horizontalScrolls).toHaveLength(0)

      const chevronsInTabBar = tabBar.findAll(
        node =>
          String(node.type) === 'Ionicons' &&
          node.props.name === 'chevron-forward'
      )
      expect(chevronsInTabBar).toHaveLength(0)

      const expectedIds = [
        'progress',
        'handbook',
        'bills',
        'blockchain',
        'security',
      ]
      tabs.forEach((tab, index) => {
        expect(tab.props.className).toContain('flex-1')
        act(() => {
          tab.props.onPress()
        })
        expect(mocks.setActiveTab).toHaveBeenCalledWith(expectedIds[index])
      })
    })
  })

  describe('landlord spacing', () => {
    it('adds mb-4 after LandlordWalletCard, border-t on shortcuts section, and bg-surface + pt-3 on landlord actions', () => {
      mocks.role = 'landlord'
      const root = renderScreen().root

      const walletWrapper = root.find(
        node =>
          String(node.type) === 'View' &&
          String(node.props.className).includes('mb-4')
      )
      expect(
        walletWrapper.findAllByType('LandlordWalletCard' as never)
      ).toHaveLength(1)

      const titleNode = root.find(
        node =>
          String(node.type) === 'Text' && textOf(node) === 'Tiện ích thuê nhà'
      )
      expect(titleNode.parent?.props.className).toContain('border-t')

      const newListingBtnText = root.find(
        node => String(node.type) === 'Text' && textOf(node) === 'Đăng tin mới'
      )
      const actionsBar = newListingBtnText.parent?.parent
      expect(actionsBar?.props.className).toContain('bg-surface')
      expect(actionsBar?.props.className).toContain('pt-3')
      expect(actionsBar?.props.className).not.toContain('bg-white')
    })
  })
})
