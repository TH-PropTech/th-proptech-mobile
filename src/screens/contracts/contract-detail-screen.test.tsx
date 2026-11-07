import { createElement } from 'react'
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

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Pressable: 'Pressable',
  Text: 'Text',
  View: 'View',
}))
vi.mock('expo-router', () => ({ router: { back: vi.fn() } }))
vi.mock('@/hooks/use-app', () => ({ useApp: () => ({ user }) }))
vi.mock('@/shared/ui/screen', () => ({ Screen: 'Screen' }))
vi.mock('@/features/contracts/api/contracts-api', () => ({
  getMobileContract: vi.fn(),
  getMobileContractView: vi.fn(),
}))
vi.mock('@/features/contracts/lib/contract-labels', () => ({
  displayOrNotUpdated: (value: string) => value,
}))
vi.mock('@/features/contracts/components/contract-trust-panel', () => ({
  MobileContractTrustPanel: 'MobileContractTrustPanel',
}))
vi.mock('@/features/contracts/components/contract-document-cards', () => ({
  ContractAmendmentsCard: 'ContractAmendmentsCard',
  ContractDocumentCard: 'ContractDocumentCard',
}))
vi.mock('@/features/contracts/components/contract-overview-cards', () => ({
  ContractPartiesCard: 'ContractPartiesCard',
  ContractProgressCard: 'ContractProgressCard',
  ContractSummaryCard: 'ContractSummaryCard',
  NextActionCard: 'NextActionCard',
}))
vi.mock('@/features/contracts/components/MoveOutCards', () => ({
  MoveOutCards: 'MoveOutCards',
}))
vi.mock('@/features/contracts/components/LandlordMoveOutCard', () => ({
  LandlordMoveOutCard: 'LandlordMoveOutCard',
}))
vi.mock('@/features/contracts/components/use-move-out', () => ({
  useMoveOut: vi.fn(() => ({ stage: 'not-started', handover: null })),
}))
vi.mock('@/features/contracts/components/ChangeRequestCards', () => ({
  ChangeRequestCards: 'ChangeRequestCards',
}))
vi.mock('@/features/contracts/components/use-change-requests', () => ({
  useChangeRequests: vi.fn(() => ({})),
}))
vi.mock('@/features/contracts/components/OccupantRequestCard', () => ({
  OccupantRequestCard: 'OccupantRequestCard',
}))
vi.mock('@/features/contracts/components/use-occupant-requests', () => ({
  useOccupantRequests: vi.fn(() => ({})),
}))
vi.mock('@/features/contracts/components/EvidencePackageButton', () => ({
  EvidencePackageButton: 'EvidencePackageButton',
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

const view = (withSettlement: boolean): MobileContractView =>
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
    ...(withSettlement ? { settlement } : {}),
  }) as unknown as MobileContractView

async function renderScreen(
  nextContract: MobileContract,
  withSettlement = true
): Promise<ReactTestRenderer> {
  vi.mocked(getMobileContract).mockResolvedValue(nextContract)
  vi.mocked(getMobileContractView).mockResolvedValue(view(withSettlement))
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

beforeEach(() => {
  vi.clearAllMocks()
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
