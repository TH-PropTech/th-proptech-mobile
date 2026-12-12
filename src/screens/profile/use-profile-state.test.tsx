import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { describe, expect, it, vi, beforeEach } from 'vitest'

import { useProfileState } from './use-profile-state'
import type { UseProfileStateResult } from './types'

const mocks = vi.hoisted(() => ({
  mockAlert: vi.fn(),
  mockReplace: vi.fn(),
  mockPush: vi.fn(),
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

  it('chỉ tải phiên và tùy chọn thông báo, không gọi /contracts hay /payments', async () => {
    const getHook = mount()
    await flush()

    const paths = mocks.apiClientGet.mock.calls.map(c => String(c[0]))
    expect(paths.sort()).toEqual([
      '/users/me/notification-preferences',
      '/users/me/sessions',
    ])
    expect(getHook().activeSessions).toHaveLength(2)
    expect(getHook().notifChannels).toEqual({ email: true, push: false })
  })

  it('retry tải lại phiên và tùy chọn thông báo', async () => {
    const getHook = mount()
    await flush()
    mocks.apiClientGet.mockClear()

    await act(async () => {
      await getHook().retry()
    })

    expect(mocks.apiClientGet).toHaveBeenCalledTimes(2)
  })

  it('notification channel toggle: optimistic update with rollback on failure', async () => {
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
})
