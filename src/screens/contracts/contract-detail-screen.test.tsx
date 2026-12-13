import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getMobileContract,
  getMobileContractView,
  type MobileContract,
  type MobileContractView,
} from '@/features/contracts/api/contracts-api'
import { useMoveOut } from '@/features/contracts/components/use-move-out'
import { useOccupantRequests } from '@/features/contracts/components/use-occupant-requests'
import { ContractDetailScreen } from './contract-detail-screen'

const user = { id: 'u-dual', roles: ['tenant', 'landlord'] }

let pullRefreshLoad: (() => Promise<unknown> | void) | null = null
const mockRefreshControl = { type: 'RefreshControl' }

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Modal: 'Modal',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Share: { share: vi.fn(async () => ({ action: 'sharedAction' })) },
  Text: 'Text',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('expo-router', () => ({
  router: { back: vi.fn() },
  useFocusEffect: vi.fn(),
}))
vi.mock('@/hooks/use-app', () => ({ useApp: () => ({ user }) }))
vi.mock('@/hooks/use-pull-refresh', () => ({
  usePullRefresh: (load: () => Promise<unknown> | void) => {
    pullRefreshLoad = load
    return mockRefreshControl
  },
}))
vi.mock('@/shared/ui/screen', () => ({
  Screen: ({
    header,
    children,
    ...rest
  }: {
    header?: ReactNode
    children?: ReactNode
  }) => createElement('Screen' as never, rest as never, header, children),
}))
vi.mock('@/shared/ui/app-header', () => ({ AppHeader: 'AppHeader' }))
vi.mock('@/shared/ui/badge', () => ({ Badge: 'Badge' }))
vi.mock('@/shared/ui/card', () => ({ Card: 'Card' }))
vi.mock('@/shared/ui/skeleton', () => ({ Skeleton: 'Skeleton' }))
vi.mock('@/features/contracts/api/contracts-api', () => ({
  getMobileContract: vi.fn(),
  getMobileContractView: vi.fn(),
}))
vi.mock('@/features/contracts/lib/contract-labels', async importOriginal => {
  const actual =
    await importOriginal<
      typeof import('@/features/contracts/lib/contract-labels')
    >()
  return {
    ...actual,
    displayOrNotUpdated: (value: string) => value,
  }
})
vi.mock('@/features/contracts/components/MaintenanceSection', () => ({
  MaintenanceSection: () => null,
}))
vi.mock('@/features/contracts/components/DisputeCard', () => ({
  DisputeCard: () => null,
}))
vi.mock('@/features/contracts/components/ContractReviewCard', () => ({
  ContractReviewCard: () => null,
}))
vi.mock('@/features/contracts/components/use-contract-termination', () => ({
  useContractTermination: vi.fn(() => ({
    requests: [],
    grounds: [],
    openRequest: null,
    isLoading: false,
    busy: false,
    actionError: null,
    loadError: null,
    create: vi.fn(),
    accept: vi.fn(),
    reject: vi.fn(),
    cancel: vi.fn(),
    acknowledge: vi.fn(),
    objectTo: vi.fn(),
    reload: vi.fn(),
  })),
}))
vi.mock('@/features/contracts/components/termination-status-card', () => ({
  TerminationStatusCard: 'TerminationStatusCard',
}))
vi.mock('@/features/contracts/components/termination-wizard', () => ({
  TerminationWizard: 'TerminationWizard',
}))
vi.mock('@/features/contracts/components/contract-trust-panel', () => ({
  MobileContractTrustPanel: 'MobileContractTrustPanel',
}))
vi.mock('@/features/contracts/components/contract-document-cards', () => ({
  ContractAmendmentsCard: 'ContractAmendmentsCard',
  ContractDocumentCard: 'ContractDocumentCard',
}))
vi.mock(
  '@/features/contracts/components/contract-overview-cards',
  async importOriginal => {
    const actual =
      await importOriginal<
        typeof import('@/features/contracts/components/contract-overview-cards')
      >()
    return {
      ...actual,
      ContractPartiesCard: 'ContractPartiesCard',
      ContractProgressCard: 'ContractProgressCard',
      NextActionCard: 'NextActionCard',
    }
  }
)
vi.mock('@/features/contracts/components/MoveOutCards', () => ({
  MoveOutCards: 'MoveOutCards',
}))
vi.mock('@/features/contracts/components/LandlordMoveOutCard', () => ({
  LandlordMoveOutCard: 'LandlordMoveOutCard',
}))
vi.mock('@/features/contracts/components/ReturnedNoticeCard', () => ({
  ReturnedNoticeCard: 'ReturnedNoticeCard',
}))
vi.mock('@/features/contracts/components/use-move-out', () => ({
  useMoveOut: vi.fn(() => ({
    stage: 'not-started',
    handover: null,
    actions: {},
    reload: vi.fn().mockResolvedValue(undefined),
  })),
}))
vi.mock('@/features/contracts/components/ChangeRequestCards', () => ({
  ChangeRequestCards: 'ChangeRequestCards',
}))
vi.mock('@/features/contracts/components/use-change-requests', () => ({
  useChangeRequests: vi.fn(() => ({
    reload: vi.fn().mockResolvedValue(undefined),
  })),
}))
vi.mock('@/features/contracts/components/OccupantRequestCard', () => ({
  OccupantRequestCard: 'OccupantRequestCard',
}))
vi.mock('@/features/contracts/components/use-occupant-requests', () => ({
  useOccupantRequests: vi.fn(() => ({
    reload: vi.fn(() => Promise.resolve()),
  })),
}))
vi.mock('@/features/contracts/components/LedgerEvidenceList', () => ({
  LedgerEvidenceList: 'LedgerEvidenceList',
}))
vi.mock('@/features/contracts/components/public-service-panel', () => ({
  PublicServicePanel: 'PublicServicePanel',
}))
vi.mock('@/features/payments/api/payments-api', () => ({
  confirmMobileHandover: vi.fn(),
  getMobileDepositAgreement: vi.fn(),
  getMobilePaymentProviders: vi.fn(),
  initMobileSettlement: vi.fn(),
  updateMobileHandover: vi.fn(),
}))
vi.mock('@/features/payments/components/DepositActionCard', () => ({
  DepositActionCard: 'DepositActionCard',
}))
vi.mock('@/features/payments/components/gateway-choice', () => ({
  preferredGateway: vi.fn(),
}))
vi.mock('@/features/payments/components/HandoverCard', () => ({
  HandoverCard: 'HandoverCard',
}))
vi.mock('@/features/payments/components/open-gateway', () => ({
  openGateway: vi.fn(),
}))
vi.mock('@/features/payments/components/RentPaymentsCard', () => ({
  RentPaymentsCard: 'RentPaymentsCard',
}))
vi.mock('@/features/payments/components/use-payment-return', () => ({
  usePaymentReturn: vi.fn(),
}))
vi.mock('@/features/payments/components/SettlementCard', () => ({
  SettlementCard: 'SettlementCard',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const contract = (over: Partial<MobileContract> = {}): MobileContract => ({
  _id: 'c1',
  contractCode: 'HD-1',
  propertyTitle: 'Căn hộ A',
  status: 'active',
  tenantId: 'u-dual',
  landlordId: 'u-owner',
  monthlyRent: 5_000_000,
  deposit: 10_000_000,
  signedByTenant: true,
  signedByLandlord: true,
  contractHash: null,
  blockchainAddress: null,
  ...over,
})

const settlement = {
  id: 's1',
  status: 'paid',
  total: 15_000_000,
  dueAt: '2030-01-01T00:00:00.000Z',
  lines: [],
  handover: {
    revision: 1,
    completedAt: '2030-01-02T00:00:00.000Z',
    handoverHash: 'hash-1',
  },
}

const view = (
  withSettlement: boolean,
  actions?: Record<string, boolean>
): MobileContractView =>
  ({
    contract: {
      id: 'c1',
      code: 'HD-1',
      status: 'active',
      executionPolicy: { strategy: 'DEPOSIT_FIRST', activationReady: true },
    },
    document: { amendmentHistory: [] },
    parties: { tenant: {}, landlord: {} },
    ledger: { networkMode: 'simulation', status: 'confirmed', txHash: null },
    ...(actions ? { actions } : {}),
    ...(withSettlement ? { settlement } : {}),
  }) as unknown as MobileContractView

async function renderScreen(
  nextContract: MobileContract,
  withSettlement = true,
  actions?: Record<string, boolean>
): Promise<ReactTestRenderer> {
  vi.mocked(getMobileContract).mockResolvedValue(nextContract)
  vi.mocked(getMobileContractView).mockResolvedValue(
    view(withSettlement, actions)
  )
  let renderer: ReactTestRenderer | undefined
  await act(async () => {
    renderer = create(createElement(ContractDetailScreen, { contractId: 'c1' }))
  })
  if (!renderer) throw new Error('NOT_RENDERED')
  return renderer
}

const propsOf = (
  r: ReactTestRenderer,
  type: string
): Record<string, unknown>[] =>
  r.root
    .findAll(n => String(n.type) === type)
    .map(n => n.props as Record<string, unknown>)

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

beforeEach(() => {
  vi.clearAllMocks()
  pullRefreshLoad = null
})

describe('ContractDetailScreen viewer role', () => {
  it('treats a dual-role account renting the apartment as tenant', async () => {
    const r = await renderScreen(contract())
    expect(propsOf(r, 'OccupantRequestCard')).toHaveLength(1)
    expect(propsOf(r, 'LandlordMoveOutCard')).toHaveLength(0)
    expect(propsOf(r, 'MobileContractTrustPanel')[0]?.signerRole).toBe('tenant')
    expect(vi.mocked(useOccupantRequests)).toHaveBeenLastCalledWith(
      'c1',
      expect.any(Function)
    )
  })

  it('treats the landlord of the contract as landlord with the move-out card', async () => {
    const r = await renderScreen(
      contract({ tenantId: 'u-other', landlordId: 'u-dual' })
    )
    expect(propsOf(r, 'OccupantRequestCard')).toHaveLength(0)
    expect(propsOf(r, 'LandlordMoveOutCard')[0]?.canRecord).toBe(true)
    expect(propsOf(r, 'MobileContractTrustPanel')[0]?.signerRole).toBe(
      'landlord'
    )
    expect(vi.mocked(useMoveOut)).toHaveBeenLastCalledWith('c1')
  })

  it('renders no role-specific UI for a non-party', async () => {
    const r = await renderScreen(
      contract({ tenantId: 'u-a', landlordId: 'u-b' })
    )
    for (const type of [
      'OccupantRequestCard',
      'LandlordMoveOutCard',
      'MobileContractTrustPanel',
      'SettlementCard',
    ]) {
      expect(propsOf(r, type)).toHaveLength(0)
    }
  })
})

describe('ContractDetailScreen settlement source', () => {
  it('renders settlement and handover cards from view.settlement', async () => {
    const r = await renderScreen(contract())
    expect(propsOf(r, 'SettlementCard')[0]?.settlement).toEqual(settlement)
    expect(propsOf(r, 'HandoverCard')[0]?.handover).toEqual(settlement.handover)
  })

  it('hides the cards when the view has no settlement', async () => {
    const r = await renderScreen(contract(), false)
    expect(propsOf(r, 'SettlementCard')).toHaveLength(0)
    expect(propsOf(r, 'HandoverCard')).toHaveLength(0)
  })
})

describe('ContractDetailScreen contract termination', () => {
  it('renders termination button when active and no open request', async () => {
    const r = await renderScreen(contract())
    const buttons = r.root.findAll(
      node =>
        String(node.type) === 'Pressable' &&
        node.props.accessibilityLabel === 'Chấm dứt hợp đồng'
    )
    expect(buttons).toHaveLength(1)
    expect(propsOf(r, 'TerminationStatusCard')).toHaveLength(0)
    expect(propsOf(r, 'TerminationWizard')[0]?.visible).toBe(false)

    // Press button opens wizard
    await act(async () => {
      buttons[0]?.props.onPress()
    })
    expect(propsOf(r, 'TerminationWizard')[0]?.visible).toBe(true)
  })

  const terminateButtons = (r: ReactTestRenderer): unknown[] =>
    r.root.findAll(
      node =>
        String(node.type) === 'Pressable' &&
        node.props.accessibilityLabel === 'Chấm dứt hợp đồng'
    )

  it('offers termination once both parties signed even though the deposit is unpaid', async () => {
    const r = await renderScreen(
      contract({ status: 'fully-signed-pending-deposit' }),
      false,
      { canTerminate: true, canCancel: false }
    )
    expect(terminateButtons(r)).toHaveLength(1)
    expect(propsOf(r, 'CancelContractCard')).toHaveLength(0)
  })

  it('keeps termination hidden when the server does not allow it', async () => {
    const r = await renderScreen(
      contract({ status: 'awaiting-signature', signedByLandlord: false }),
      false,
      { canTerminate: false, canCancel: false }
    )
    expect(terminateButtons(r)).toHaveLength(0)
  })

  it('renders TerminationStatusCard when there is an open request', async () => {
    const openReq = {
      _id: 'r1',
      contractId: 'c1',
      mode: 'unilateral',
      initiatorRole: 'tenant',
      initiatorId: 'u-dual',
      counterpartyId: 'u-owner',
      groundCode: 'LNO_172_3_A',
      reason: 'Lý do',
      attachments: [],
      effectiveDate: '2026-12-08',
      noticeDaysApplied: 30,
      status: 'delivered',
      deliveredAt: '2026-11-08',
      response: null,
      documentHash: 'h',
      createdAt: '2026-11-08',
      updatedAt: '2026-11-08',
    }

    const { useContractTermination } =
      await import('@/features/contracts/components/use-contract-termination')
    vi.mocked(useContractTermination).mockReturnValue({
      requests: [openReq as never],
      grounds: [],
      openRequest: openReq as never,
      isLoading: false,
      busy: false,
      actionError: null,
      loadError: null,
      create: vi.fn(),
      accept: vi.fn(),
      reject: vi.fn(),
      cancel: vi.fn(),
      acknowledge: vi.fn(),
      objectTo: vi.fn(),
      reload: vi.fn(),
    })

    const r = await renderScreen(contract())
    expect(propsOf(r, 'TerminationStatusCard')).toHaveLength(1)
    const buttons = r.root.findAll(
      node =>
        String(node.type) === 'Pressable' &&
        node.props.accessibilityLabel === 'Chấm dứt hợp đồng'
    )
    expect(buttons).toHaveLength(0)
  })
})

describe('ContractDetailScreen header and summary', () => {
  it('renders AppHeader with title "Hợp đồng", back button, and icon guide without text Quay lại or Tải lại', async () => {
    const r = await renderScreen(
      contract({
        contractCode: 'HD-2026-009',
        propertyTitle: 'Vinhomes Central Park - Studio #3005',
      })
    )

    const header = r.root.findByType('AppHeader' as never)
    expect(header.props.title).toBe('Hợp đồng')
    expect(header.props.showBack).toBe(true)
    expect(header.props.actions?.props?.variant).toBe('icon')

    const reloadButtons = r.root.findAll(
      node =>
        String(node.type) === 'Pressable' &&
        node.props.accessibilityLabel === 'Tải lại hợp đồng'
    )
    expect(reloadButtons).toHaveLength(0)

    const text = collectText(r.toJSON())
    expect(text).not.toContain('Quay lại')
    expect(text).not.toContain('Tải lại')
    expect(text).toContain('HD-2026-009')
    expect(
      text.match(/Vinhomes Central Park - Studio #3005/g) ?? []
    ).toHaveLength(1)
  })
})

describe('ContractDetailScreen refresh', () => {
  it('passes refreshControl to Screen and reloads contract and view on pull-to-refresh', async () => {
    const r = await renderScreen(contract())
    expect(getMobileContractView).toHaveBeenCalledTimes(1)
    expect(getMobileContract).toHaveBeenCalledTimes(1)

    const screen = r.root.findByType('Screen' as never)
    expect(screen.props.refreshControl).toBe(mockRefreshControl)
    expect(pullRefreshLoad).toEqual(expect.any(Function))

    await act(async () => {
      await pullRefreshLoad?.()
    })

    expect(getMobileContractView).toHaveBeenCalledTimes(2)
    expect(getMobileContract).toHaveBeenCalledTimes(2)
  })
})

describe('ContractDetailScreen skeleton, error retry, validity period, and shortened code', () => {
  it('renders Skeleton while loading and preserves sticky header', async () => {
    vi.mocked(getMobileContract).mockReturnValue(new Promise(() => undefined))
    vi.mocked(getMobileContractView).mockReturnValue(
      new Promise(() => undefined)
    )

    let r!: ReactTestRenderer
    await act(async () => {
      r = create(createElement(ContractDetailScreen, { contractId: 'c1' }))
    })

    expect(r.root.findAllByType('Skeleton' as never).length).toBeGreaterThan(0)
    expect(r.root.findByType('AppHeader' as never)).toBeDefined()
  })

  it('shows friendly error message with "Thử lại" button that reloads contract', async () => {
    vi.mocked(getMobileContract).mockRejectedValueOnce(
      new Error('Network timeout')
    )
    vi.mocked(getMobileContractView).mockRejectedValueOnce(
      new Error('Network timeout')
    )

    let r!: ReactTestRenderer
    await act(async () => {
      r = create(createElement(ContractDetailScreen, { contractId: 'c1' }))
    })

    const text = collectText(r.toJSON())
    expect(text).toContain('Không thể tải hợp đồng')
    expect(text).not.toContain('Network timeout')

    const retryBtn = r.root
      .findAllByType('Pressable' as never)
      .find(n => collectText(n.children).trim() === 'Thử lại')
    expect(retryBtn).toBeDefined()

    vi.mocked(getMobileContract).mockResolvedValueOnce(contract())
    vi.mocked(getMobileContractView).mockResolvedValueOnce(view(false))

    await act(async () => {
      retryBtn?.props.onPress()
    })

    expect(getMobileContract).toHaveBeenCalledTimes(2)
    expect(getMobileContractView).toHaveBeenCalledTimes(2)
  })

  it('shows validity period with remaining days and shortens long contract code with copy button', async () => {
    const futureEnd = new Date(Date.now() + 10 * 86_400_000).toISOString()
    const r = await renderScreen(
      contract({
        contractCode: 'HD-APP-6b0123456789213f',
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: futureEnd,
      })
    )

    const text = collectText(r.toJSON())
    expect(text).toContain('HD-APP-6b0…213f')
    expect(text).toContain('còn 10 ngày')

    const copyBtn = r.root
      .findAllByType('Pressable' as never)
      .find(n => n.props.accessibilityLabel === 'Sao chép mã hợp đồng')
    expect(copyBtn).toBeDefined()
  })
})
