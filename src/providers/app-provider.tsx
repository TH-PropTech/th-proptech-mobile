import {
  createContext,
  useMemo,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react'
import type { ReactNode } from 'react'
import { Alert, AppState } from 'react-native'
import type { Booking, UserProfile } from '@/domain/types'
import { getDefaultRole, resolveRole, type AppRole } from '@/domain/role'
import { bookings as initialBookings, profile } from '@/data/rental'
import { mobileRepository } from '@/data/repository'
import {
  apiClient,
  getAuthToken,
  initApiClient,
  onSessionExpired,
  setAuthToken,
  setRefreshToken,
} from '@/shared/api/api-client'
import * as SecureStore from 'expo-secure-store'
import { fetchUnreadCount } from '@/features/notifications/api/notifications-api'
import { usePushRegistration } from '@/features/notifications/push/use-push-registration'

const ROLE_STORE_KEY = 'activeRole'

/** Hồ sơ lưu từ bản cũ dùng `role`; đổi sang `roles` khi khôi phục phiên. */
function withLegacyRoles(stored: UserProfile & { role?: string }): UserProfile {
  const { role, ...rest } = stored
  return role && !rest.roles?.length ? { ...rest, roles: [role] } : rest
}

interface BookingDraft {
  propertyId: string
  propertyTitle: string
  visitAt: string
  method: Booking['method']
  tenantName?: string | undefined
  tenantPhone?: string | undefined
}

interface ApiBookingItem {
  _id?: string
  id?: string
  apartmentId?: string
  apartmentTitle?: string
  visitAt?: string
  method?: Booking['method']
  status?: Booking['status']
  consultantId?: string
}

export interface ToastState {
  message: string
  visible: boolean
  type: 'success' | 'info' | 'error'
}

export interface AppContextValue {
  user: UserProfile
  /** Vai đang dùng cho toàn app; luôn là vai tài khoản thực sự có. */
  role: AppRole
  setRole: (role: AppRole) => void
  authenticated: boolean
  initializing: boolean
  favorites: string[]
  bookings: Booking[]
  unreadCount: number
  refreshUnreadCount: () => Promise<void>
  refreshFavorites?: () => Promise<void>
  clearFavorites?: () => Promise<void>
  signIn: (profileData?: UserProfile) => void
  /** Merges fields into the signed-in profile, e.g. a KYC status that changed after login. */
  updateUser?: (patch: Partial<UserProfile>) => void
  signOut: () => void
  toggleFavorite: (propertyId: string, propertyTitle?: string) => void
  createBooking: (draft: BookingDraft) => Promise<Booking>
  toast: ToastState
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void
  hideToast: () => void
}

export const AppContext = createContext<AppContextValue | null>(null)

interface AppProviderProps {
  children: ReactNode
}

export function AppProvider({
  children,
}: AppProviderProps): React.ReactElement {
  const [isInitializing, setIsInitializing] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [user, setUser] = useState<UserProfile>(profile)
  const [storedRole, setStoredRole] = useState<AppRole | null>(null)
  const role = resolveRole(storedRole ?? getDefaultRole(user), user)
  const [favorites, setFavorites] = useState<string[]>(['PROP-CAR-101'])
  const [bookings, setBookings] = useState<Booking[]>(initialBookings)
  const [unreadCount, setUnreadCount] = useState(0)
  const [toast, setToast] = useState<ToastState>({
    message: '',
    visible: false,
    type: 'info',
  })
  const isLoggingInRef = useRef(false)
  // Bumped on every sign-in and sign-out so a slow sign-out cannot wipe a newer session.
  const sessionEpochRef = useRef(0)

  useEffect(() => {
    async function loadPersistedSession() {
      try {
        const { accessToken } = await initApiClient()
        const storedUserProfile = await SecureStore.getItemAsync('userProfile')
        if (accessToken && storedUserProfile) {
          const savedRole = await SecureStore.getItemAsync(ROLE_STORE_KEY)
          if (savedRole === 'tenant' || savedRole === 'landlord')
            setStoredRole(savedRole)
          setUser(withLegacyRoles(JSON.parse(storedUserProfile)))
          setAuthenticated(true)
        }
      } catch (err) {
        console.warn('Failed to restore session:', err)
      } finally {
        setIsInitializing(false)
      }
    }
    loadPersistedSession()
  }, [])

  useEffect(() => {
    const unsubscribe = onSessionExpired(() => {
      setUser(profile)
      setAuthenticated(false)
      setStoredRole(null)
      SecureStore.deleteItemAsync('userProfile').catch(() => {})
      SecureStore.deleteItemAsync(ROLE_STORE_KEY).catch(() => {})
    })
    return unsubscribe
  }, [])

  const syncBookings = useCallback(async () => {
    try {
      const data = await apiClient.get<{ items: ApiBookingItem[] }>(
        '/bookings/my?limit=100'
      )
      if (data && data.items) {
        const mapped: Booking[] = data.items.map((b: ApiBookingItem) => ({
          id: b._id || b.id || '',
          propertyId: b.apartmentId || '',
          propertyTitle: b.apartmentTitle || 'Căn hộ',
          visitAt: b.visitAt ? new Date(b.visitAt).toLocaleString('vi-VN') : '',
          method: b.method || 'onsite',
          status: b.status || 'pending',
          consultant: b.consultantId || 'Đang phân công',
        }))
        setBookings(mapped)
      }
    } catch (err) {
      console.warn('Failed to sync bookings from API, using local:', err)
    }
  }, [])

  const syncFavorites = useCallback(async () => {
    try {
      const cloudFavorites = await mobileRepository.listFavorites()
      // Cloud is the source of truth: an empty list is valid, null = failed.
      if (cloudFavorites) setFavorites(cloudFavorites)
    } catch (err) {
      console.warn('Failed to sync favorites from API, using local:', err)
    }
  }, [])

  const refreshUnreadCount = useCallback(async (): Promise<void> => {
    try {
      setUnreadCount(await fetchUnreadCount())
    } catch (err) {
      console.warn('Failed to load unread notification count:', err)
    }
  }, [])

  const { unregister: unregisterPush } = usePushRegistration({
    authenticated,
    onReceived: () => void refreshUnreadCount(),
  })

  useEffect(() => {
    if (!authenticated) {
      setUnreadCount(0)
      return
    }
    void refreshUnreadCount()
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void refreshUnreadCount()
    })
    return () => subscription.remove()
  }, [authenticated, refreshUnreadCount])

  useEffect(() => {
    if (authenticated) {
      syncBookings()
      if (isLoggingInRef.current) {
        isLoggingInRef.current = false
      } else {
        syncFavorites()
      }
    } else {
      setBookings(initialBookings)
    }
  }, [authenticated, syncBookings, syncFavorites])

  const value = useMemo<AppContextValue>(() => {
    const showToast = (
      message: string,
      type: 'success' | 'info' | 'error' = 'info'
    ): void => {
      setToast({ message, visible: true, type })
    }

    const hideToast = (): void => {
      setToast(prev => ({ ...prev, visible: false }))
    }

    const toggleFavorite = (
      propertyId: string,
      propertyTitle?: string
    ): void => {
      if (!authenticated) {
        Alert.alert(
          'Yêu cầu đăng nhập',
          'Bạn phải đăng nhập mới có thể thêm vào yêu thích.',
          [{ text: 'Đóng', style: 'cancel' }]
        )
        return
      }

      const isAdding = !favorites.includes(propertyId)
      setFavorites(current =>
        isAdding
          ? [...current, propertyId]
          : current.filter(id => id !== propertyId)
      )

      if (isAdding) {
        void mobileRepository.addFavorite(propertyId)
        showToast(
          propertyTitle
            ? `Đã lưu: ${propertyTitle}`
            : 'Đã thêm vào danh sách yêu thích!',
          'success'
        )
      } else {
        void mobileRepository.removeFavorite(propertyId)
        showToast(
          propertyTitle
            ? `Đã bỏ lưu: ${propertyTitle}`
            : 'Đã xóa khỏi danh sách yêu thích!',
          'info'
        )
      }
    }

    const clearFavorites = async (): Promise<void> => {
      setFavorites([])
      if (authenticated) {
        await mobileRepository.clearFavorites()
      }
    }

    const refreshFavorites = async (): Promise<void> => {
      if (authenticated) {
        const cloudFavorites = await mobileRepository.listFavorites()
        if (cloudFavorites) setFavorites(cloudFavorites)
      }
    }

    const createBooking = async (draft: BookingDraft): Promise<Booking> => {
      try {
        const body: Record<string, string> = {
          apartmentId: draft.propertyId,
          visitAt: new Date(draft.visitAt).toISOString(),
          method: draft.method,
        }
        if (draft.tenantName) body.tenantName = draft.tenantName
        if (draft.tenantPhone) body.tenantPhone = draft.tenantPhone

        const res = await apiClient.post<ApiBookingItem>('/bookings', body)
        const bookingId = res._id || res.id
        if (!bookingId) {
          throw new Error('Server did not return a booking id')
        }
        const newBooking: Booking = {
          id: bookingId,
          propertyId: res.apartmentId || draft.propertyId,
          propertyTitle: res.apartmentTitle || draft.propertyTitle,
          visitAt: res.visitAt
            ? new Date(res.visitAt).toLocaleString('vi-VN')
            : draft.visitAt,
          method: res.method || draft.method,
          status: res.status || 'pending',
          consultant: res.consultantId || 'Đang phân công',
        }
        setBookings(current => [newBooking, ...current])
        return newBooking
      } catch (err) {
        console.error('Failed to create booking:', err)
        throw err
      }
    }

    return {
      user,
      role,
      setRole: (next: AppRole): void => {
        const resolved = resolveRole(next, user)
        if (resolved === role) return
        setStoredRole(resolved)
        SecureStore.setItemAsync(ROLE_STORE_KEY, resolved).catch(() => {})
      },
      authenticated,
      initializing: isInitializing,
      favorites,
      bookings,
      unreadCount,
      refreshUnreadCount,
      refreshFavorites,
      clearFavorites,
      toast,
      showToast,
      hideToast,
      signIn: (profileData?: UserProfile): void => {
        if (!getAuthToken()) {
          console.warn('signIn called without an access token; ignoring.')
          return
        }
        if (profileData) {
          setUser(profileData)
          SecureStore.setItemAsync(
            'userProfile',
            JSON.stringify(profileData)
          ).catch(() => {})
        }
        sessionEpochRef.current += 1
        isLoggingInRef.current = true
        setAuthenticated(true)

        // Sync guest/local favorites to cloud on login
        if (favorites.length > 0) {
          void mobileRepository.syncFavorites(favorites).then(synced => {
            if (synced && synced.length > 0) {
              setFavorites(synced)
            }
          })
        } else {
          void mobileRepository.listFavorites().then(cloudFavs => {
            if (cloudFavs) setFavorites(cloudFavs)
          })
        }
      },
      signOut: (): void => {
        const epoch = ++sessionEpochRef.current
        setUser(profile)
        setAuthenticated(false)
        setFavorites(['PROP-CAR-101'])
        setStoredRole(null)
        SecureStore.deleteItemAsync('userProfile').catch(() => {})
        SecureStore.deleteItemAsync(ROLE_STORE_KEY).catch(() => {})
        // Hủy push token khi phiên còn hiệu lực; không bao giờ ném lỗi.
        void unregisterPush().finally(() => {
          // Another account may have signed in while the push token was being removed.
          if (sessionEpochRef.current !== epoch) return
          setAuthToken(null).catch(() => {})
          setRefreshToken(null).catch(() => {})
        })
      },
      toggleFavorite,
      createBooking,
      updateUser: (patch: Partial<UserProfile>): void => {
        // Skip a no-op so a status sync on screen mount cannot loop through the context value.
        if (
          Object.entries(patch).every(
            ([key, val]) => user[key as keyof UserProfile] === val
          )
        )
          return
        const next = { ...user, ...patch }
        setUser(next)
        SecureStore.setItemAsync('userProfile', JSON.stringify(next)).catch(
          () => {}
        )
      },
    }
  }, [
    authenticated,
    bookings,
    favorites,
    isInitializing,
    unreadCount,
    refreshUnreadCount,
    unregisterPush,
    user,
    role,
    toast,
  ])

  if (isInitializing) {
    return <></>
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
