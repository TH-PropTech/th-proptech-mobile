import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { describe, expect, it, vi, beforeEach } from 'vitest'

import { useProfileState, pickActiveContract } from './use-profile-state'
import type { UseProfileStateResult } from './types'

const mocks = vi.hoisted(() => ({
  mockAlert: vi.fn(),
  mockReplace: vi.fn(),
  mockPush: vi.fn(),
  getMobileContractsMock: vi.fn(),
  apiClientGet: vi.fn(),
  apiClientPut: vi.fn(),
  apiClientPatch: vi.fn(),
  apiClientDelete: vi.fn(),
}))

vi.mock('react-native', () => ({
  Alert: { alert: mocks.mockAlert },
  AppState: { addEventListener: vi.fn().mockReturnValue({ remove: vi.fn() }) },
  Platform: { select: vi.fn(x => x?.default || null), OS: 'ios' },
}))

vi.mock('expo-router', () => ({
  router: {
    replace: mocks.mockReplace,
    push: mocks.mockPush,
  },
}))

vi.mock('expo-secure-store', () => ({
  getItemAsync: vi.fn().mockResolvedValue(null),
  setItemAsync: vi.fn().mockResolvedValue(undefined),
  deleteItemAsync: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({
    user: {
      id: 'u1',
      fullName: 'Ngô Nhựt Huy',
      email: 'huy@example.com',
      phone: '0912345678',
      role: 'tenant',
      roles: ['tenant'],
      kycStatus: 'verified',
    },
    signOut: vi.fn(),
  }),
}))

vi.mock('@/features/contracts/api/contracts-api', () => ({
  getMobileContracts: mocks.getMobileContractsMock,
}))

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    get: mocks.apiClientGet,
    put: mocks.apiClientPut,
    patch: mocks.apiClientPatch,
    delete: mocks.apiClientDelete,
  },
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const flush = (): Promise<void> => act(async () => Promise.resolve())

function mount() {
  let current: UseProfileStateResult | undefined
  function Harness(): null {
    current = useProfileState()
    return null
  }
  act(() => {
    create(createElement(Harness))
  })
  return (): UseProfileStateResult => {
    if (!current) throw new Error('hook chưa được render')
    return current
  }
}

describe('useProfileState', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.apiClientGet.mockImplementation(async (path: string) => {
      if (path === '/users/me/sessions') {
        return {
          items: [
            {
              id: 's-1',
              deviceLabel: 'iPhone 15 Pro (Thiết bị này)',
              ipMasked: '14.162.***.***',
              lastActiveAt: '2026-10-31T10:00:00Z',
              isCurrent: true,
            },
            {
              id: 's-2',
              deviceLabel: 'Chrome trên Windows',
              ipMasked: '113.161.***.***',
              lastActiveAt: '2026-10-30T10:00:00Z',
              isCurrent: false,
            },
          ],
        }
      }
      if (path === '/users/me/notification-preferences') {
        return { email: true, push: false }
      }
      return {}
    })
  })

  it('3-state loading: starts loading and transitions to ready on success', async () => {
    mocks.getMobileContractsMock.mockResolvedValueOnce([
      {
        _id: 'ctr-1',
        contractCode: 'CTR-001',
        propertyTitle: 'Căn hộ A',
        status: 'active',
        monthlyRent: 8000000,
        deposit: 8000000,
        signedByTenant: true,
        signedByLandlord: true,
        startDate: '2026-11-01',
        paymentDay: 5,
        contractHash: '0xabc123',
        blockchainAddress: null,
      },
    ])

    const getHook = mount()
    expect(getHook().status).toBe('loading')

    await flush()

    expect(getHook().status).toBe('ready')
    expect(getHook().contracts).toHaveLength(1)
    expect(getHook().activeContract?._id).toBe('ctr-1')
    expect(getHook().firstMonthPaid).toBe(true)
    expect(getHook().bills).toHaveLength(2)
    expect(getHook().blockchainLogs).toHaveLength(1)
  })

  it('3-state loading: transitions to error on failure and recovers with retry', async () => {
    mocks.getMobileContractsMock.mockRejectedValueOnce(
      new Error('Mạng không ổn định')
    )

    const getHook = mount()
    await flush()

    expect(getHook().status).toBe('error')
    expect(getHook().errorMessage).toBe('Mạng không ổn định')
    expect(getHook().contracts).toHaveLength(0)

    // Retry happy path
    mocks.getMobileContractsMock.mockResolvedValueOnce([])

    await act(async () => {
      getHook().retry()
      await Promise.resolve()
    })

    expect(getHook().status).toBe('ready')
    expect(getHook().errorMessage).toBeNull()
  })

  it('notification channel toggle: optimistic update with rollback on failure', async () => {
    mocks.getMobileContractsMock.mockResolvedValue([])
    mocks.apiClientPut.mockRejectedValueOnce(new Error('Server 500'))

    const getHook = mount()
    await flush()

    expect(getHook().notifChannels.email).toBe(true)

    // Toggle email off (fail)
    await act(async () => {
      await getHook().handleToggleNotifChannel('email')
    })

    // Rollback to true
    expect(getHook().notifChannels.email).toBe(true)
    expect(mocks.mockAlert).toHaveBeenCalledWith(
      'Lỗi',
      'Không thể lưu cài đặt thông báo. Đã hoàn tác.'
    )
  })

  it('session revocation: deletes from API and removes from list', async () => {
    mocks.getMobileContractsMock.mockResolvedValue([])
    mocks.apiClientDelete.mockResolvedValueOnce({})

    const getHook = mount()
    await flush()

    expect(getHook().activeSessions).toHaveLength(2)

    await act(async () => {
      await getHook().handleRevokeSession('s-2')
    })

    expect(mocks.apiClientDelete).toHaveBeenCalledWith('/users/me/sessions/s-2')
    expect(getHook().activeSessions).toHaveLength(1)
    expect(getHook().activeSessions[0]?.id).toBe('s-1')
  })

  it('pickActiveContract prioritizes active contract, then pending', () => {
    const contracts = [
      { _id: '1', status: 'draft' },
      { _id: '2', status: 'active' },
      { _id: '3', status: 'deposit-paid' },
    ] as never

    expect(pickActiveContract(contracts)?._id).toBe('2')
    expect(pickActiveContract([contracts[0], contracts[2]])?._id).toBe('3')
    expect(pickActiveContract([contracts[0]])?._id).toBe('1')
    expect(pickActiveContract([])).toBeNull()
  })
})
