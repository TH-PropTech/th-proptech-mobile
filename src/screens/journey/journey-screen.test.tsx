import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { router } from 'expo-router'
import { canSwitchRole } from '@/domain/role'
import { useJourneyState } from './use-journey-state'
import { JourneyScreen } from './journey-screen'

vi.mock('react-native', () => ({
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('expo-router', () => ({
  router: { push: vi.fn() },
  useFocusEffect: vi.fn(),
}))
vi.mock('@/shared/ui/screen', () => ({ Screen: 'Screen' }))
vi.mock('@/shared/ui/app-header', () => ({
  AppHeader: ({ title, actions }: { title?: string; actions?: ReactNode }) =>
    createElement('AppHeader' as never, { title } as never, actions),
}))
vi.mock('@/shared/ui/progress-bar', () => ({ ProgressBar: 'ProgressBar' }))
vi.mock('@/features/journey/journey-rail', () => ({
  JourneyRail: 'JourneyRail',
}))
vi.mock('@/features/journey/transaction-card', () => ({
  TransactionCard: 'TransactionCard',
}))
vi.mock('@/shared/lib/format', () => ({
  shortenHash: (h: string) => h,
}))
vi.mock('@/features/journey/journey-modals', () => ({
  TransactionDetailsModal: 'TransactionDetailsModal',
  ContractSignModal: 'ContractSignModal',
}))
vi.mock('./deadline-label', () => ({
  describeDeadline: () => null,
}))
vi.mock('./record-event-label', () => ({
  getRecordEventLabel: (e: string) => e,
}))
vi.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: () => undefined,
}))
vi.mock('./use-journey-state', () => ({
  useJourneyState: vi.fn(),
}))
vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({ user: { id: 'u-1', role: 'both' } }),
}))
vi.mock('@/domain/role', () => ({
  canSwitchRole: vi.fn(() => true),
}))
vi.mock('./components/tenant-action-cards', () => ({
  TenantActionCards: 'TenantActionCards',
}))
vi.mock('./components/landlord-action-cards', () => ({
  LandlordActionCards: 'LandlordActionCards',
}))
vi.mock(
  '@/features/rental-application/components/RentalApplicationsPanel',
  () => ({
    RentalApplicationsPanel: 'RentalApplicationsPanel',
  })
)
vi.mock('@/features/journey/api/journey-api', () => ({
  cancelBooking: vi.fn(),
}))
vi.mock('@/features/journey/booking-status', () => ({
  bookingStatusLabel: (s: string) => s,
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function collectText(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(collectText).join(' ')
  }
  if (node && typeof node === 'object') {
    const obj = node as { children?: unknown[] }
    if (Array.isArray(obj.children)) {
      return obj.children.map(collectText).join(' ')
    }
  }
  return ''
}

function makeJourneyState(
  overrides: Partial<ReturnType<typeof useJourneyState>> = {}
): ReturnType<typeof useJourneyState> {
  return {
    roleTab: 'tenant',
    setRoleTab: vi.fn(),
    activeTab: 'progress',
    setActiveTab: vi.fn(),
    reload: vi.fn(async () => undefined),
    progress: 40,
    nextStep: null,
    steps: [],
    handoverChecklist: [],
    signature: '',
    setSignature: vi.fn(),
    handlePayDeposit: vi.fn(),
    setShowSignModal: vi.fn(),
    showSignModal: false,
    handlePayFirstRent: vi.fn(),
    toggleHandoverItem: vi.fn(),
    handleConfirmHandover: vi.fn(),
    moveOut: null,
    moveOutContractId: null,
    handleApproveBooking: vi.fn(),
    handleConfirmLandlordDeposit: vi.fn(),
    handleConfirmLandlordHandover: vi.fn(),
    setStepsAndTrigger: vi.fn(),
    bookings: [],
    contracts: [],
    activeContract: null,
    selectedContractId: null,
    setSelectedContractId: vi.fn(),
    payments: [],
    records: [],
    selectedTx: null,
    setSelectedTx: vi.fn(),
    handleSignContract: vi.fn(),
    handleSignLandlordContract: vi.fn(),
    ...overrides,
  } as ReturnType<typeof useJourneyState>
}

function renderJourney(): ReactTestRenderer {
  let tree!: ReactTestRenderer
  act(() => {
    tree = create(createElement(JourneyScreen))
  })
  return tree
}

describe('JourneyScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(canSwitchRole).mockReturnValue(true)
  })

  it('renders "Hợp đồng" button in AppHeader actions that navigates to /contracts and removes standalone button', () => {
    vi.mocked(useJourneyState).mockReturnValue(makeJourneyState())
    const tree = renderJourney()

    const header = tree.root.findByType('AppHeader' as never)
    expect(header.props.title).toBe('Hồ sơ thuê')

    const headerButton = header
      .findAllByType('Pressable' as never)
      .find(node => node.props.accessibilityLabel === 'Hợp đồng của tôi')
    expect(headerButton).toBeDefined()
    expect(headerButton?.props.className).toContain('border-border')
    expect(headerButton?.props.className).toContain('min-h-[44px]')
    expect(collectText(headerButton?.children)).toContain('Hợp đồng')

    const icon = headerButton?.findByType('Ionicons' as never)
    expect(icon?.props.name).toBe('document-text-outline')

    act(() => {
      headerButton?.props.onPress()
    })
    expect(router.push).toHaveBeenCalledWith('/contracts')

    // Standalone "Hợp đồng của tôi" button block is removed
    const allTexts = tree.root
      .findAllByType('Text' as never)
      .map(node => collectText(node.children).trim())
    expect(allTexts).not.toContain('Hợp đồng của tôi')
  })

  it('renders sub-tabs with underline style and >= 44px touch targets', () => {
    vi.mocked(useJourneyState).mockReturnValue(
      makeJourneyState({ activeTab: 'progress' })
    )
    const tree = renderJourney()

    const tabs = tree.root
      .findAllByType('Pressable' as never)
      .filter(node => node.props.accessibilityRole === 'tab')
    expect(tabs).toHaveLength(3)

    const [progressTab, transactionsTab, blockchainTab] = tabs
    expect(progressTab?.props.className).toContain('min-h-[44px]')
    expect(progressTab?.props.className).toContain('border-b-2')
    expect(progressTab?.props.className).toContain('border-primary')
    expect(progressTab?.findByType('Text' as never).props.className).toContain(
      'text-fg'
    )

    expect(transactionsTab?.props.className).toContain('min-h-[44px]')
    expect(transactionsTab?.props.className).toContain('border-transparent')
    expect(
      transactionsTab?.findByType('Text' as never).props.className
    ).toContain('text-muted')

    expect(blockchainTab?.props.className).toContain('min-h-[44px]')
    expect(blockchainTab?.props.className).toContain('border-transparent')
    expect(collectText(blockchainTab?.children)).toContain('Đối soát')
  })

  it('renders active contract context banner and switches between contracts', () => {
    const setSelectedContractId = vi.fn()
    const c1 = {
      id: 'c-1',
      code: 'HD-001',
      propertyTitle: 'Vinhomes Smart City - 2PN',
      monthlyRent: 14500000,
      deposit: 14500000,
      status: 'active' as const,
      signedByTenant: true,
    }
    const c2 = {
      id: 'c-2',
      code: 'HD-002',
      propertyTitle: 'Masteri West Heights - Studio',
      monthlyRent: 9500000,
      deposit: 9500000,
      status: 'awaiting-signature' as const,
      signedByTenant: false,
    }
    vi.mocked(useJourneyState).mockReturnValue(
      makeJourneyState({
        activeContract: c1,
        contracts: [c1, c2],
        setSelectedContractId,
      })
    )

    const tree = renderJourney()
    const allTexts = tree.root
      .findAllByType('Text' as never)
      .map(node => collectText(node.children).trim())

    expect(allTexts).toContain('Hồ sơ đang theo dõi')
    expect(allTexts).toContain('Vinhomes Smart City - 2PN')
    expect(allTexts).toContain('Mã hợp đồng: HD-001')

    const openBtn = tree.root
      .findAllByType('Pressable' as never)
      .find(
        node =>
          node.props.accessibilityLabel === 'Mở chi tiết hợp đồng đang theo dõi'
      )
    expect(openBtn).toBeDefined()
    act(() => {
      openBtn?.props.onPress()
    })
    expect(router.push).toHaveBeenCalledWith('/contracts/c-1')

    const secondChip = tree.root
      .findAllByType('Pressable' as never)
      .find(node =>
        collectText(node.children).includes('Masteri West Heights - Studio')
      )
    expect(secondChip).toBeDefined()
    act(() => {
      secondChip?.props.onPress()
    })
    expect(setSelectedContractId).toHaveBeenCalledWith('c-2')
  })

  it('resets activeTab to "progress" ("Tiến trình") when switching role', () => {
    const setRoleTab = vi.fn()
    const setActiveTab = vi.fn()
    vi.mocked(useJourneyState).mockReturnValue(
      makeJourneyState({
        roleTab: 'tenant',
        activeTab: 'transactions',
        setRoleTab,
        setActiveTab,
      })
    )
    const tree = renderJourney()

    const landlordBtn = tree.root
      .findAllByType('Pressable' as never)
      .find(node => collectText(node.children).includes('Tôi cho thuê'))
    expect(landlordBtn).toBeDefined()

    act(() => {
      landlordBtn?.props.onPress()
    })

    expect(setRoleTab).toHaveBeenCalledWith('landlord')
    expect(setActiveTab).toHaveBeenCalledWith('progress')

    const tenantBtn = tree.root
      .findAllByType('Pressable' as never)
      .find(node => collectText(node.children).includes('Tôi đi thuê'))
    expect(tenantBtn).toBeDefined()

    act(() => {
      tenantBtn?.props.onPress()
    })

    expect(setRoleTab).toHaveBeenCalledWith('tenant')
    expect(setActiveTab).toHaveBeenCalledWith('progress')
  })
})
