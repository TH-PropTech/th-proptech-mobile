import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { router } from 'expo-router'
import { useJourneyState } from './use-journey-state'
import { JourneyDetailScreen } from './journey-detail-screen'

vi.mock('react-native', () => ({
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('expo-router', () => ({
  router: { push: vi.fn(), back: vi.fn() },
  useFocusEffect: vi.fn(),
}))
vi.mock('@/shared/ui/screen', () => ({ Screen: 'Screen' }))
vi.mock('@/shared/ui/keyboard-aware-scroll-view', () => ({
  KeyboardAwareScrollView: 'KeyboardAwareScrollView',
}))
vi.mock('@/shared/ui/app-header', () => ({
  AppHeader: ({
    title,
    subtitle,
    actions,
  }: {
    title?: string
    subtitle?: string
    actions?: ReactNode
  }) =>
    createElement('AppHeader' as never, { title, subtitle } as never, actions),
}))
vi.mock('@/features/journey/journey-rail', () => ({
  JourneyRail: 'JourneyRail',
}))
vi.mock('@/features/journey/transaction-card', () => ({
  TransactionCard: 'TransactionCard',
}))
vi.mock('@/features/journey/journey-modals', () => ({
  TransactionDetailsModal: 'TransactionDetailsModal',
  ContractSignModal: 'ContractSignModal',
}))
vi.mock('./deadline-label', () => ({
  describeDeadline: () => null,
}))
vi.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: () => undefined,
}))
vi.mock('./use-journey-state', () => ({
  useJourneyState: vi.fn(),
}))
vi.mock('./components/tenant-action-cards', () => ({
  TenantActionCards: 'TenantActionCards',
}))
vi.mock('./components/landlord-action-cards', () => ({
  LandlordActionCards: 'LandlordActionCards',
}))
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
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(collectText).join(' ')
  if (node && typeof node === 'object') {
    const obj = node as { children?: unknown[] }
    if (Array.isArray(obj.children))
      return obj.children.map(collectText).join(' ')
  }
  return ''
}

describe('JourneyDetailScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders item header, 2 sub-tabs ("Tiến trình", "Giao dịch"), and opens contract', () => {
    const setActiveTab = vi.fn()
    vi.mocked(useJourneyState).mockReturnValue({
      roleTab: 'landlord',
      setRoleTab: vi.fn(),
      activeTab: 'progress',
      setActiveTab,
      reload: vi.fn(async () => undefined),
      progress: 83,
      nextStep: {
        id: 'handover',
        label: 'Bàn giao nhà',
        description: 'Xác nhận hiện trạng thiết bị trước khi giao chìa khóa.',
        status: 'current',
      },
      steps: [],
      handoverChecklist: {
        livingRoom: 'Tốt',
        bedroom: 'Tốt',
        kitchen: 'Tốt',
        bathroom: 'Tốt',
      },
      signature: '',
      setSignature: vi.fn(),
      handlePayDeposit: vi.fn(),
      setShowSignModal: vi.fn(),
      showSignModal: false,
      handlePayFirstRent: vi.fn(),
      toggleHandoverItem: vi.fn(),
      handleConfirmHandover: vi.fn(),
      moveOut: {} as never,
      moveOutContractId: null,
      handleApproveBooking: vi.fn(),
      handleRejectBooking: vi.fn(),
      handleConfirmLandlordDeposit: vi.fn(),
      handleConfirmLandlordHandover: vi.fn(),
      setStepsAndTrigger: vi.fn(),
      bookings: [],
      items: [],
      activeItem: {
        id: 'contract-c1',
        kind: 'contract',
        contractId: 'c1',
        bookingId: null,
        propertyTitle: 'Vinhomes Smart City - 2PN',
        code: 'HD-001',
        statusLabel: 'Đang hiệu lực',
        isClosed: false,
        progress: 83,
        nextStep: undefined,
        steps: [],
        bookings: [],
        contracts: [],
        payments: [],
        records: [],
      },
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
      isLoading: false,
      loadError: null,
      setHandoverChecklist: vi.fn(),
    })

    let tree!: ReactTestRenderer
    act(() => {
      tree = create(
        createElement(JourneyDetailScreen, {
          itemId: 'contract-c1',
        })
      )
    })

    const header = tree.root.findByType('AppHeader' as never)
    expect(header.props.title).toBe('Vinhomes Smart City - 2PN')
    expect(header.props.subtitle).toBe('Mã hợp đồng: HD-001')

    const contractBtn = header
      .findAllByType('Pressable' as never)
      .find(node => node.props.accessibilityLabel === 'Mở hợp đồng chi tiết')
    expect(contractBtn).toBeDefined()
    act(() => {
      contractBtn?.props.onPress()
    })
    expect(router.push).toHaveBeenCalledWith('/contracts/c1')

    const tabs = tree.root
      .findAllByType('Pressable' as never)
      .filter(node => node.props.accessibilityRole === 'tab')
    expect(tabs).toHaveLength(2)
    expect(tree.root.findAllByType('ProgressBar' as never)).toHaveLength(0)
    expect(collectText(tree.root)).toContain('Hiện tại:')
    expect(collectText(tabs[0]?.children)).toContain('Tiến trình')
    expect(collectText(tabs[1]?.children)).toContain('Giao dịch')
    expect(collectText(tree.root)).not.toContain('Đối soát')
    expect(
      tree.root.findAllByType('KeyboardAwareScrollView' as never)
    ).toHaveLength(1)
  })

  it('uses CONTRACT_STATUS_META for completed and terminated contracts in Giao dịch tab', () => {
    vi.mocked(useJourneyState).mockReturnValue({
      roleTab: 'tenant',
      setRoleTab: vi.fn(),
      activeTab: 'transactions',
      setActiveTab: vi.fn(),
      reload: vi.fn(async () => undefined),
      progress: 100,
      nextStep: undefined,
      steps: [],
      handoverChecklist: {
        livingRoom: 'Tốt',
        bedroom: 'Tốt',
        kitchen: 'Tốt',
        bathroom: 'Tốt',
      },
      signature: '',
      setSignature: vi.fn(),
      handlePayDeposit: vi.fn(),
      setShowSignModal: vi.fn(),
      showSignModal: false,
      handlePayFirstRent: vi.fn(),
      toggleHandoverItem: vi.fn(),
      handleConfirmHandover: vi.fn(),
      moveOut: {} as never,
      moveOutContractId: null,
      handleApproveBooking: vi.fn(),
      handleRejectBooking: vi.fn(),
      handleConfirmLandlordDeposit: vi.fn(),
      handleConfirmLandlordHandover: vi.fn(),
      setStepsAndTrigger: vi.fn(),
      bookings: [],
      items: [],
      activeItem: {
        id: 'contract-c1',
        kind: 'contract',
        contractId: 'c1',
        bookingId: null,
        propertyTitle: 'Vinhomes Smart City - 2PN',
        code: 'HD-001',
        statusLabel: 'Đã hoàn tất',
        isClosed: true,
        progress: 100,
        nextStep: undefined,
        steps: [],
        bookings: [],
        contracts: [],
        payments: [],
        records: [],
      },
      contracts: [
        {
          id: 'c1',
          code: 'HD-001',
          propertyTitle: 'Căn A',
          status: 'completed' as never,
          monthlyRent: 10_000_000,
          deposit: 20_000_000,
          signedByTenant: true,
        },
        {
          id: 'c2',
          code: 'HD-002',
          propertyTitle: 'Căn B',
          status: 'terminated' as never,
          monthlyRent: 12_000_000,
          deposit: 24_000_000,
          signedByTenant: true,
        },
      ],
      activeContract: null,
      selectedContractId: null,
      setSelectedContractId: vi.fn(),
      payments: [],
      records: [],
      selectedTx: null,
      setSelectedTx: vi.fn(),
      handleSignContract: vi.fn(),
      handleSignLandlordContract: vi.fn(),
      isLoading: false,
      loadError: null,
      setHandoverChecklist: vi.fn(),
    })

    let tree!: ReactTestRenderer
    act(() => {
      tree = create(
        createElement(JourneyDetailScreen, {
          itemId: 'contract-c1',
        })
      )
    })

    const txCards = tree.root.findAllByType('TransactionCard' as never)
    expect(txCards.map(card => card.props.status)).toEqual([
      'Đã hoàn tất',
      'Đã chấm dứt',
    ])
    expect(txCards.map(card => card.props.status)).not.toContain('Chờ ký')
  })
})
