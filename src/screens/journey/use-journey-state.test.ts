import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadJourneySnapshot } from '@/features/journey/api/journey-items'
import { useMoveOut } from '@/features/contracts/components/use-move-out'
import {
  useJourneyState,
  type UseJourneyStateResult,
} from './use-journey-state'
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const app = vi.hoisted(() => ({ role: 'tenant' as 'tenant' | 'landlord' }))

vi.mock('react-native', () => ({ Alert: { alert: vi.fn() } }))
vi.mock('@/shared/api/api-client', () => ({ apiClient: { get: vi.fn() } }))
vi.mock('expo-router', () => ({ router: { push: vi.fn() } }))
vi.mock('@/hooks/use-app', () => ({
  useApp: (): Record<string, unknown> => ({
    user: { kycStatus: 'verified' },
    role: app.role,
    setRole: vi.fn(),
  }),
}))
vi.mock('@/features/appointments/api/appointments-api', () => ({
  approveBooking: vi.fn(),
  rejectBooking: vi.fn(),
}))
vi.mock('@/features/contracts/api/contracts-api', () => ({
  getMobileContracts: vi.fn(),
}))
vi.mock('@/features/contracts/components/use-move-out', () => ({
  useMoveOut: vi.fn(() => ({ stage: 'not-started' })),
}))
vi.mock('@/features/journey/api/journey-items', () => ({
  loadJourneySnapshot: vi.fn(),
}))

const contract = (id: string, status: string): never =>
  ({
    _id: id,
    status,
    tenantId: 't-1',
    landlordId: 'l-1',
    apartmentId: `apt-${id}`,
    monthlyRent: 5_000_000,
    depositAmount: 10_000_000,
  }) as never

async function renderJourneyHook(): Promise<{
  current: () => UseJourneyStateResult
}> {
  let state: UseJourneyStateResult | undefined
  function Harness(): null {
    state = useJourneyState()
    return null
  }
  await act(async () => {
    create(createElement(Harness))
  })
  return {
    current: () => state!,
  }
}

describe('useJourneyState', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    app.role = 'tenant'
    vi.mocked(loadJourneySnapshot).mockResolvedValue({
      bookings: [],
      contracts: [contract('c-1', 'pending'), contract('c-2', 'active')],
      payments: [],
      items: [],
    })
  })

  it('loads one snapshot on mount and derives the move-out contract from it', async () => {
    const hook = await renderJourneyHook()

    expect(loadJourneySnapshot).toHaveBeenCalledTimes(1)
    expect(hook.current().moveOutContractId).toBe('c-2')
    expect(useMoveOut).toHaveBeenLastCalledWith('c-2')
    expect(hook.current().contracts.map(c => c.id)).toEqual(['c-1', 'c-2'])
  })

  it('switches the selected contract without fetching again', async () => {
    const hook = await renderJourneyHook()

    await act(async () => hook.current().setSelectedContractId('c-1'))

    expect(loadJourneySnapshot).toHaveBeenCalledTimes(1)
    expect(hook.current().activeContract?.id).toBe('c-1')
  })

  it('reload fetches the snapshot once more', async () => {
    const hook = await renderJourneyHook()

    await act(async () => hook.current().reload())

    expect(loadJourneySnapshot).toHaveBeenCalledTimes(2)
  })

  it('has no move-out contract for a landlord', async () => {
    app.role = 'landlord'
    const hook = await renderJourneyHook()

    expect(hook.current().moveOutContractId).toBeNull()
    expect(useMoveOut).toHaveBeenLastCalledWith(null)
  })
})
