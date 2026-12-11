import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProvider, type AppContextValue } from './app-provider'
import { useApp } from '@/hooks/use-app'
import { mobileRepository } from '@/data/repository'
import {
  initApiClient,
  setAuthToken,
  setRefreshToken,
} from '@/shared/api/api-client'
import * as SecureStore from 'expo-secure-store'

vi.mock('react-native', () => ({
  Alert: {
    alert: vi.fn(),
  },
  AppState: {
    addEventListener: vi.fn().mockReturnValue({ remove: vi.fn() }),
  },
}))

vi.mock('expo-secure-store', () => ({
  getItemAsync: vi.fn().mockResolvedValue(null),
  setItemAsync: vi.fn().mockResolvedValue(undefined),
  deleteItemAsync: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/shared/api/api-client', () => ({
  initApiClient: vi
    .fn()
    .mockResolvedValue({ accessToken: null, refreshToken: null }),
  getAuthToken: vi.fn().mockReturnValue('mock-token'),
  setAuthToken: vi.fn().mockResolvedValue(undefined),
  setRefreshToken: vi.fn().mockResolvedValue(undefined),
  onSessionExpired: vi.fn().mockReturnValue(() => {}),
  apiClient: {
    get: vi.fn().mockResolvedValue({ items: [] }),
    post: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/data/repository', () => ({
  mobileRepository: {
    listFavorites: vi.fn().mockResolvedValue(['PROP-CLOUD-1']),
    syncFavorites: vi
      .fn()
      .mockResolvedValue(['PROP-SYNCED-1', 'PROP-SYNCED-2']),
    addFavorite: vi.fn().mockResolvedValue(true),
    removeFavorite: vi.fn().mockResolvedValue(true),
    clearFavorites: vi.fn().mockResolvedValue(true),
  },
}))

vi.mock('@/features/notifications/api/notifications-api', () => ({
  fetchUnreadCount: vi.fn().mockResolvedValue(0),
}))

const { unregisterPush } = vi.hoisted(() => ({
  unregisterPush: vi.fn(),
}))

vi.mock('@/features/notifications/push/use-push-registration', () => ({
  usePushRegistration: () => ({ unregister: unregisterPush }),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('AppProvider favorites integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('syncs local favorites upon signIn', async () => {
    let contextValue!: AppContextValue

    function Consumer(): null {
      contextValue = useApp()
      return null
    }

    await act(async () => {
      create(createElement(AppProvider, null, createElement(Consumer)))
    })

    expect(contextValue).toBeDefined()
    expect(contextValue.authenticated).toBe(false)

    // Trigger signIn
    await act(async () => {
      contextValue.signIn({
        id: 'user-1',
        fullName: 'Nguyen Van A',
        email: 'a@example.com',
        phone: '0901234567',
        roles: ['tenant'],
        kycStatus: 'verified',
      })
    })

    expect(contextValue.authenticated).toBe(true)
    expect(mobileRepository.syncFavorites).toHaveBeenCalledWith(
      expect.arrayContaining(['PROP-CAR-101'])
    )
    expect(contextValue.favorites).toEqual(['PROP-SYNCED-1', 'PROP-SYNCED-2'])
  })

  it('merges a changed KYC status into the profile and persists it', async () => {
    let contextValue!: AppContextValue

    function Consumer(): null {
      contextValue = useApp()
      return null
    }

    await act(async () => {
      create(createElement(AppProvider, null, createElement(Consumer)))
    })
    const before = contextValue.user

    await act(async () => {
      contextValue.updateUser?.({ kycStatus: 'pending' })
    })

    expect(contextValue.user).toEqual({ ...before, kycStatus: 'pending' })
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'userProfile',
      JSON.stringify({ ...before, kycStatus: 'pending' })
    )
  })

  it('ignores an update that changes nothing', async () => {
    let contextValue!: AppContextValue

    function Consumer(): null {
      contextValue = useApp()
      return null
    }

    await act(async () => {
      create(createElement(AppProvider, null, createElement(Consumer)))
    })
    const before = contextValue.user
    vi.mocked(SecureStore.setItemAsync).mockClear()

    await act(async () => {
      contextValue.updateUser?.({ kycStatus: before.kycStatus })
    })

    expect(contextValue.user).toBe(before)
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled()
  })

  describe('switching accounts', () => {
    const accountA = {
      id: 'user-a',
      fullName: 'A',
      email: 'a@example.com',
      phone: '0900000001',
      roles: ['tenant'],
      kycStatus: 'verified' as const,
    }
    const accountB = { ...accountA, id: 'user-b', email: 'b@example.com' }

    async function mountProvider(): Promise<{ ctx: () => AppContextValue }> {
      let contextValue!: AppContextValue
      function Consumer(): null {
        contextValue = useApp()
        return null
      }
      await act(async () => {
        create(createElement(AppProvider, null, createElement(Consumer)))
      })
      return { ctx: () => contextValue }
    }

    it('keeps the new account tokens when the old sign-out finishes late', async () => {
      let finishUnregister: () => void = () => undefined
      unregisterPush.mockReturnValue(
        new Promise<void>(resolve => {
          finishUnregister = resolve
        })
      )
      const { ctx } = await mountProvider()
      await act(async () => ctx().signIn(accountA))

      act(() => ctx().signOut())
      await act(async () => ctx().signIn(accountB))
      vi.mocked(setAuthToken).mockClear()
      vi.mocked(setRefreshToken).mockClear()

      await act(async () => {
        finishUnregister()
        await Promise.resolve()
      })

      expect(setAuthToken).not.toHaveBeenCalled()
      expect(setRefreshToken).not.toHaveBeenCalled()
      expect(ctx().user.id).toBe('user-b')
    })

    it('clears the tokens once a plain sign-out finishes', async () => {
      unregisterPush.mockResolvedValue(undefined)
      const { ctx } = await mountProvider()
      await act(async () => ctx().signIn(accountA))
      vi.mocked(setAuthToken).mockClear()

      await act(async () => {
        ctx().signOut()
        await Promise.resolve()
      })

      expect(setAuthToken).toHaveBeenCalledWith(null)
      expect(setRefreshToken).toHaveBeenCalledWith(null)
    })
  })

  describe('active role', () => {
    const bothRoles = {
      id: 'user-both',
      fullName: 'Both',
      email: 'both@example.com',
      phone: '0900000002',
      roles: ['tenant', 'landlord'],
      kycStatus: 'verified' as const,
    }

    async function mount(): Promise<() => AppContextValue> {
      let contextValue!: AppContextValue
      function Consumer(): null {
        contextValue = useApp()
        return null
      }
      await act(async () => {
        create(createElement(AppProvider, null, createElement(Consumer)))
      })
      return () => contextValue
    }

    it('persists the chosen role and ignores roles the account lacks', async () => {
      const ctx = await mount()
      await act(async () => ctx().signIn(bothRoles))
      expect(ctx().role).toBe('tenant')

      act(() => ctx().setRole('landlord'))
      expect(ctx().role).toBe('landlord')
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
        'activeRole',
        'landlord'
      )

      await act(async () => ctx().signIn({ ...bothRoles, roles: ['tenant'] }))
      expect(ctx().role).toBe('tenant')
      vi.mocked(SecureStore.setItemAsync).mockClear()
      act(() => ctx().setRole('landlord'))
      expect(ctx().role).toBe('tenant')
      expect(SecureStore.setItemAsync).not.toHaveBeenCalled()
    })

    it('restores the saved role with the session and clears it on sign-out', async () => {
      vi.mocked(initApiClient).mockResolvedValueOnce({
        accessToken: 'valid-token',
        refreshToken: 'valid-refresh',
      })
      vi.mocked(SecureStore.getItemAsync).mockImplementation(async key =>
        key === 'userProfile'
          ? JSON.stringify(bothRoles)
          : key === 'activeRole'
            ? 'landlord'
            : null
      )
      const ctx = await mount()
      expect(ctx().role).toBe('landlord')

      await act(async () => {
        ctx().signOut()
        await Promise.resolve()
      })
      expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('activeRole')
      expect(ctx().role).toBe('tenant')
      vi.mocked(SecureStore.getItemAsync).mockResolvedValue(null)
    })
  })

  it('clears favorites when clearFavorites is called', async () => {
    vi.mocked(initApiClient).mockResolvedValueOnce({
      accessToken: 'valid-token',
      refreshToken: 'valid-refresh',
    })

    let contextValue!: AppContextValue

    function Consumer(): null {
      contextValue = useApp()
      return null
    }

    await act(async () => {
      create(createElement(AppProvider, null, createElement(Consumer)))
    })

    await act(async () => {
      if (contextValue.clearFavorites) {
        await contextValue.clearFavorites()
      }
    })

    expect(contextValue.favorites).toEqual([])
  })

  describe('cloud is the source of truth for a restored session', () => {
    async function mountRestoredSession(): Promise<{
      get: () => AppContextValue
    }> {
      vi.mocked(initApiClient).mockResolvedValueOnce({
        accessToken: 'valid-token',
        refreshToken: 'valid-refresh',
      })
      vi.mocked(SecureStore.getItemAsync).mockResolvedValueOnce(
        JSON.stringify({ id: 'user-1', fullName: 'A', roles: ['tenant'] })
      )
      let contextValue!: AppContextValue
      function Consumer(): null {
        contextValue = useApp()
        return null
      }
      await act(async () => {
        create(createElement(AppProvider, null, createElement(Consumer)))
      })
      return { get: (): AppContextValue => contextValue }
    }

    it('replaces local favorites with an empty cloud list on launch', async () => {
      vi.mocked(mobileRepository.listFavorites).mockResolvedValueOnce([])
      const ctx = await mountRestoredSession()
      expect(ctx.get().authenticated).toBe(true)
      expect(ctx.get().favorites).toEqual([])
    })

    it('keeps local favorites when the cloud request fails (null)', async () => {
      vi.mocked(mobileRepository.listFavorites).mockResolvedValueOnce(null)
      const ctx = await mountRestoredSession()
      expect(ctx.get().favorites).toEqual(['PROP-CAR-101'])
    })

    it('refreshFavorites applies an empty cloud list (cleared on another device)', async () => {
      const ctx = await mountRestoredSession()
      expect(ctx.get().favorites).toEqual(['PROP-CLOUD-1'])

      vi.mocked(mobileRepository.listFavorites).mockResolvedValueOnce([])
      await act(async () => {
        await ctx.get().refreshFavorites?.()
      })
      expect(ctx.get().favorites).toEqual([])
    })

    it('refreshFavorites keeps current state when the request fails', async () => {
      const ctx = await mountRestoredSession()
      vi.mocked(mobileRepository.listFavorites).mockResolvedValueOnce(null)
      await act(async () => {
        await ctx.get().refreshFavorites?.()
      })
      expect(ctx.get().favorites).toEqual(['PROP-CLOUD-1'])
    })
  })
})
