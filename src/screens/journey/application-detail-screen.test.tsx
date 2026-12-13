import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Alert } from 'react-native'
import { respondRentalApplicationMobile } from '@/features/rental-application/api/rental-application-api'
import { useJourneyState } from './use-journey-state'
import { ApplicationDetailScreen } from './application-detail-screen'

vi.mock('react-native', () => ({
  Alert: { alert: vi.fn() },
  Pressable: 'Pressable',
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
}))
vi.mock('expo-router', () => ({
  router: { push: vi.fn(), back: vi.fn() },
  useFocusEffect: vi.fn(),
}))
vi.mock('@/shared/ui/screen', () => ({ Screen: 'Screen' }))
vi.mock('@/shared/ui/app-header', () => ({
  AppHeader: ({ title, subtitle }: { title?: string; subtitle?: string }) =>
    createElement('AppHeader' as never, { title, subtitle } as never),
}))
vi.mock('@/shared/ui/keyboard-aware-scroll-view', () => ({
  KeyboardAwareScrollView: ({ children }: { children?: ReactNode }) =>
    createElement('KeyboardAwareScrollView' as never, null, children),
}))
vi.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: () => undefined,
}))
vi.mock('./use-journey-state', () => ({
  useJourneyState: vi.fn(),
}))
vi.mock('@/features/rental-application/api/rental-application-api', () => ({
  respondRentalApplicationMobile: vi.fn(),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function collectText(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(collectText).join(' ')
  if (node && typeof node === 'object') {
    const obj = node as { children?: unknown[] }
    if (Array.isArray(obj.children)) {
      return obj.children.map(collectText).join(' ')
    }
  }
  return ''
}

function makeState(
  roleTab: 'tenant' | 'landlord',
  appOverrides: Partial<{
    status: 'pending' | 'accepted' | 'rejected'
    reasonCode: string | null
  }> = {}
): ReturnType<typeof useJourneyState> {
  return {
    roleTab,
    setRoleTab: vi.fn(),
    activeTab: 'progress',
    setActiveTab: vi.fn(),
    reload: vi.fn(async () => undefined),
    progress: 15,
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
    items: [
      {
        id: 'app-a1',
        kind: 'application',
        contractId: null,
        bookingId: null,
        propertyTitle: 'Sunwah Pearl - 1PN',
        code: null,
        statusLabel:
          appOverrides.status === 'rejected' ? 'Đã từ chối' : 'Chờ duyệt',
        statusTone:
          appOverrides.status === 'rejected' ? 'neutral-muted' : 'warning',
        isPending: appOverrides.status !== 'rejected',
        isClosed: appOverrides.status === 'rejected',
        progress: 15,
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
          status: appOverrides.status ?? 'pending',
          reasonCode: appOverrides.reasonCode ?? null,
          actorTimestamp: null,
          createdAt: '2026-06-01T00:00:00.000Z',
          packageSnapshot: {
            packageId: 'pkg-1',
            version: 1,
            durationMonths: 12,
            monthlyRent: 15_000_000,
            resolvedDepositAmount: 30_000_000,
          },
        },
      },
    ],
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
  } as unknown as ReturnType<typeof useJourneyState>
}

describe('ApplicationDetailScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows read-only info, visible reason label, and Accept/Reject buttons for landlord', async () => {
    vi.mocked(useJourneyState).mockReturnValue(makeState('landlord'))
    vi.mocked(respondRentalApplicationMobile).mockResolvedValue({} as never)

    let tree!: ReactTestRenderer
    act(() => {
      tree = create(
        createElement(ApplicationDetailScreen, { applicationId: 'a1' })
      )
    })

    const text = collectText(tree.toJSON())
    expect(text).toContain('Sunwah Pearl - 1PN')
    expect(text).toContain('2 người')
    expect(text).toContain('Kỹ sư')
    expect(text).toContain('15.000.000 ₫/tháng')
    expect(text).toContain('30.000.000 ₫')
    expect(text).toContain('Lý do duyệt hoặc từ chối')

    const input = tree.root.findByType('TextInput' as never)
    expect(input.props.accessibilityLabel).toBe('Lý do duyệt hoặc từ chối')

    const rejectBtn = tree.root
      .findAllByType('Pressable' as never)
      .find(n => collectText(n.children).trim() === 'Từ chối')
    expect(rejectBtn).toBeDefined()

    // Empty reason triggers validation alert
    act(() => {
      rejectBtn?.props.onPress()
    })
    expect(Alert.alert).toHaveBeenCalledWith(
      'Lưu ý',
      'Vui lòng nhập lý do trước khi xác nhận.'
    )

    // Enter reason and accept
    act(() => {
      input.props.onChangeText('Phù hợp tiêu chí')
    })
    const acceptBtn = tree.root
      .findAllByType('Pressable' as never)
      .find(n => collectText(n.children).trim() === 'Chấp nhận')
    act(() => {
      acceptBtn?.props.onPress()
    })
    expect(Alert.alert).toHaveBeenLastCalledWith(
      'Xác nhận chấp nhận',
      expect.any(String),
      expect.any(Array)
    )
  })

  it('hides decision buttons and displays rejection reason for tenant', () => {
    vi.mocked(useJourneyState).mockReturnValue(
      makeState('tenant', {
        status: 'rejected',
        reasonCode: 'Vượt quá số người ở cho phép',
      })
    )

    let tree!: ReactTestRenderer
    act(() => {
      tree = create(
        createElement(ApplicationDetailScreen, { applicationId: 'a1' })
      )
    })

    const text = collectText(tree.toJSON())
    expect(text).toContain('Lý do từ chối')
    expect(text).toContain('Vượt quá số người ở cho phép')
    expect(tree.root.findAllByType('TextInput' as never)).toHaveLength(0)
  })
})
