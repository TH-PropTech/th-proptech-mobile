import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { router, useFocusEffect } from 'expo-router'
import { canSwitchRole } from '@/domain/role'
import { useJourneyState } from './use-journey-state'
import { JourneyScreen } from './journey-screen'

vi.mock('react-native', () => ({
  Alert: { alert: vi.fn() },
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  TextInput: 'TextInput',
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
vi.mock('@/features/rental-application/api/rental-application-api', () => ({
  respondRentalApplicationMobile: vi.fn(),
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
    activeItem: null,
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
    ...overrides,
  }
}

function renderJourney(): ReactTestRenderer {
  let tree!: ReactTestRenderer
  act(() => {
    tree = create(createElement(JourneyScreen))
  })
  return tree
}

describe('JourneyScreen (Master List)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(canSwitchRole).mockReturnValue(true)
  })

  it('skips the reload on the first focus and reloads when the tab is focused again', () => {
    const state = makeJourneyState()
    vi.mocked(useJourneyState).mockReturnValue(state)
    let onFocus: (() => void) | undefined
    vi.mocked(useFocusEffect).mockImplementation(cb => {
      onFocus = cb as () => void
    })
    renderJourney()

    act(() => onFocus?.())
    expect(state.reload).not.toHaveBeenCalled()

    act(() => onFocus?.())
    expect(state.reload).toHaveBeenCalledTimes(1)
  })

  it('renders "Hợp đồng" button in AppHeader actions that navigates to /contracts', () => {
    vi.mocked(useJourneyState).mockReturnValue(makeJourneyState())
    const tree = renderJourney()

    const header = tree.root.findByType('AppHeader' as never)
    expect(header.props.title).toBe('Hồ sơ thuê')

    const headerButton = header
      .findAllByType('Pressable' as never)
      .find(node => node.props.accessibilityLabel === 'Hợp đồng của tôi')
    expect(headerButton).toBeDefined()
    expect(collectText(headerButton?.children)).toContain('Hợp đồng')

    act(() => {
      headerButton?.props.onPress()
    })
    expect(router.push).toHaveBeenCalledWith('/contracts')
  })

  it('renders 4 filter tabs in order ("Tất cả", "Chờ duyệt", "Đang xử lý", "Đã kết thúc") with unified JourneyItem cards', () => {
    vi.mocked(useJourneyState).mockReturnValue(
      makeJourneyState({
        roleTab: 'landlord',
        items: [
          {
            id: 'app-a1',
            kind: 'application',
            contractId: null,
            bookingId: null,
            propertyTitle: 'Sunwah Pearl - 1PN',
            code: null,
            statusLabel: 'Chờ duyệt',
            isPending: true,
            isClosed: false,
            progress: 15,
            nextStep: {
              id: 'application',
              label: 'Duyệt đơn thuê',
              description: '2 người · 12 tháng · Chuyển vào 20/06/2026',
              status: 'current',
            },
            steps: [],
            bookings: [],
            contracts: [],
            payments: [],
            records: [],
            application: {
              _id: 'a1',
              apartmentId: 'apt-1',
              moveInDate: '2026-06-20',
              occupants: 2,
              occupation: 'Kỹ sư',
              hasPets: false,
              status: 'pending',
              reasonCode: null,
              actorTimestamp: null,
              createdAt: '2026-06-01T00:00:00.000Z',
            },
          },
          {
            id: 'contract-c1',
            kind: 'contract',
            contractId: 'c1',
            bookingId: null,
            propertyTitle: 'Vinhomes Smart City - 2PN',
            code: 'HD-001',
            statusLabel: 'Đang hiệu lực',
            isPending: false,
            isClosed: false,
            progress: 83,
            nextStep: {
              id: 'handover',
              label: 'Bàn giao nhà',
              description:
                'Xác nhận hiện trạng thiết bị trước khi giao chìa khóa.',
              status: 'current',
            },
            steps: [],
            bookings: [],
            contracts: [],
            payments: [],
            records: [],
          },
          {
            id: 'contract-c2',
            kind: 'contract',
            contractId: 'c2',
            bookingId: null,
            propertyTitle: 'Masteri West Heights - Studio',
            code: 'HD-002',
            statusLabel: 'Đã hủy',
            isPending: false,
            isClosed: true,
            progress: 100,
            nextStep: undefined,
            steps: [],
            bookings: [],
            contracts: [],
            payments: [],
            records: [],
          },
        ],
      })
    )

    const tree = renderJourney()
    expect(tree.root.findAllByType('ProgressBar' as never)).toHaveLength(0)
    expect(collectText(tree.root)).toContain('Hiện tại:')
    const filterTabs = tree.root
      .findAllByType('Pressable' as never)
      .filter(node => node.props.accessibilityRole === 'tab')
    expect(filterTabs.map(t => collectText(t.children).trim())).toEqual([
      'Tất cả',
      'Chờ duyệt',
      'Đang xử lý',
      'Đã kết thúc',
    ])
    expect(filterTabs[0]?.props.accessibilityState?.selected).toBe(true)

    const textsAll = tree.root
      .findAllByType('Text' as never)
      .map(node => collectText(node.children).trim())
    expect(textsAll).toContain('Sunwah Pearl - 1PN')
    expect(textsAll).toContain('Vinhomes Smart City - 2PN')
    expect(textsAll).toContain('Masteri West Heights - Studio')
    expect(textsAll).not.toContain('Đơn thuê của tôi')

    const cardBtn = tree.root
      .findAllByType('Pressable' as never)
      .find(
        node =>
          node.props.accessibilityLabel ===
          'Mở chi tiết hồ sơ Vinhomes Smart City - 2PN'
      )
    expect(cardBtn).toBeDefined()
    act(() => {
      cardBtn?.props.onPress()
    })
    expect(router.push).toHaveBeenCalledWith(
      '/journey/contract-c1?role=landlord'
    )

    act(() => {
      filterTabs[1]?.props.onPress()
    })
    const textsPending = tree.root
      .findAllByType('Text' as never)
      .map(node => collectText(node.children).trim())
    expect(textsPending).toContain('Sunwah Pearl - 1PN')
    expect(textsPending).not.toContain('Vinhomes Smart City - 2PN')
    expect(textsPending).not.toContain('Masteri West Heights - Studio')

    act(() => {
      filterTabs[2]?.props.onPress()
    })
    const textsActive = tree.root
      .findAllByType('Text' as never)
      .map(node => collectText(node.children).trim())
    expect(textsActive).toContain('Vinhomes Smart City - 2PN')
    expect(textsActive).not.toContain('Sunwah Pearl - 1PN')
    expect(textsActive).not.toContain('Masteri West Heights - Studio')

    act(() => {
      filterTabs[3]?.props.onPress()
    })
    const textsClosed = tree.root
      .findAllByType('Text' as never)
      .map(node => collectText(node.children).trim())
    expect(textsClosed).toContain('Masteri West Heights - Studio')
    expect(textsClosed).not.toContain('Sunwah Pearl - 1PN')
    expect(textsClosed).not.toContain('Vinhomes Smart City - 2PN')
    expect(textsClosed).not.toContain('Đơn thuê của tôi')
  })

  it('navigates to application detail screen on application card press without inline approve/reject inputs', () => {
    vi.mocked(useJourneyState).mockReturnValue(
      makeJourneyState({
        roleTab: 'landlord',
        items: [
          {
            id: 'app-a1',
            kind: 'application',
            contractId: null,
            bookingId: null,
            propertyTitle: 'Sunwah Pearl - 1PN',
            code: null,
            statusLabel: 'Chờ duyệt',
            statusTone: 'warning',
            isPending: true,
            isClosed: false,
            progress: 15,
            nextStep: undefined,
            steps: [],
            bookings: [],
            contracts: [],
            payments: [],
            records: [],
            application: {
              _id: 'a1',
              apartmentId: 'apt-1',
              moveInDate: '2026-06-20',
              occupants: 2,
              occupation: 'Kỹ sư',
              hasPets: false,
              status: 'pending',
              reasonCode: null,
              actorTimestamp: null,
              createdAt: '2026-06-01T00:00:00.000Z',
            },
          },
        ],
      })
    )

    const tree = renderJourney()
    expect(tree.root.findAllByType('TextInput' as never)).toHaveLength(0)

    const appCard = tree.root
      .findAllByType('Pressable' as never)
      .find(
        node =>
          node.props.accessibilityLabel ===
          'Mở chi tiết hồ sơ Sunwah Pearl - 1PN'
      )
    expect(appCard).toBeDefined()
    expect(appCard?.props.disabled).toBe(false)

    act(() => {
      appCard?.props.onPress()
    })
    expect(router.push).toHaveBeenCalledWith(
      '/journey/application/a1?role=landlord'
    )
  })

  it('shows rejection reason on rejected application card and opens contract action separately on handoff card', () => {
    vi.mocked(useJourneyState).mockReturnValue(
      makeJourneyState({
        roleTab: 'tenant',
        items: [
          {
            id: 'app-rejected',
            kind: 'application',
            contractId: null,
            bookingId: null,
            propertyTitle: 'Căn bị từ chối',
            code: null,
            statusLabel: 'Đã từ chối',
            statusTone: 'neutral-muted',
            isPending: false,
            isClosed: true,
            progress: 100,
            nextStep: undefined,
            steps: [],
            bookings: [],
            contracts: [],
            payments: [],
            records: [],
            application: {
              _id: 'a-rej',
              apartmentId: 'apt-1',
              moveInDate: '2026-06-20',
              occupants: 2,
              occupation: 'Kỹ sư',
              hasPets: false,
              status: 'rejected',
              reasonCode: 'Vượt quá số người ở cho phép',
              actorTimestamp: null,
              createdAt: '2026-06-01T00:00:00.000Z',
            },
          },
          {
            id: 'app-handoff',
            kind: 'application',
            contractId: 'c-99',
            contractStatus: 'fully-signed-pending-deposit',
            signedByTenant: true,
            bookingId: null,
            propertyTitle: 'Căn chờ cọc',
            code: null,
            statusLabel: 'Đã chấp nhận',
            statusTone: 'warning',
            isPending: false,
            isClosed: false,
            progress: 30,
            nextStep: undefined,
            steps: [],
            bookings: [],
            contracts: [],
            payments: [],
            records: [],
            application: {
              _id: 'a-ho',
              apartmentId: 'apt-2',
              moveInDate: '2026-06-20',
              occupants: 1,
              occupation: 'Kỹ sư',
              hasPets: false,
              status: 'accepted',
              reasonCode: null,
              actorTimestamp: null,
              createdAt: '2026-06-01T00:00:00.000Z',
            },
          },
        ],
      })
    )

    const tree = renderJourney()
    const fullText = collectText(tree.toJSON())
    expect(fullText).toContain('Lý do: Vượt quá số người ở cho phép')
    expect(fullText).toContain('Đã ký, chờ đặt cọc')

    const payBtn = tree.root
      .findAllByType('Pressable' as never)
      .find(node => node.props.accessibilityLabel === 'Thanh toán cọc')
    expect(payBtn).toBeDefined()

    act(() => {
      payBtn?.props.onPress({ stopPropagation: vi.fn() })
    })
    expect(router.push).toHaveBeenCalledWith('/contracts/c-99')

    const handoffCard = tree.root
      .findAllByType('Pressable' as never)
      .find(
        node =>
          node.props.accessibilityLabel === 'Mở chi tiết hồ sơ Căn chờ cọc'
      )
    act(() => {
      handoffCard?.props.onPress()
    })
    expect(router.push).toHaveBeenCalledWith(
      '/journey/application/a-ho?role=tenant'
    )
  })

  it('switches to the other role from the "Đang xem" label', () => {
    const setRoleTab = vi.fn()
    vi.mocked(useJourneyState).mockReturnValue(
      makeJourneyState({ roleTab: 'tenant', setRoleTab })
    )
    const tree = renderJourney()

    const switcher = tree.root
      .findAllByType('Pressable' as never)
      .find(node => collectText(node.children).includes('Đang xem'))
    act(() => {
      switcher?.props.onPress()
    })
    expect(setRoleTab).toHaveBeenCalledWith('landlord')
  })
})
