import { createContext, useMemo, useState, useEffect, useCallback } from 'react'
import type { ReactNode } from 'react'
import { Alert } from 'react-native'
import type { Booking, NotificationItem, UserProfile } from '@/domain/types'
import {
  bookings as initialBookings,
  initialNotifications,
  profile,
} from '@/data/rental'
import {
  apiClient,
  initApiClient,
  setAuthToken,
  setRefreshToken,
} from '@/shared/api/api-client'
import * as SecureStore from 'expo-secure-store'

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
  authenticated: boolean
  initializing: boolean
  favorites: string[]
  bookings: Booking[]
  notifications: NotificationItem[]
  unreadCount: number
  signIn: (profileData?: UserProfile) => void
  signOut: () => void
  toggleFavorite: (propertyId: string, propertyTitle?: string) => void
  createBooking: (draft: BookingDraft) => Promise<Booking>
  markAllNotificationsRead: () => void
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
  const [favorites, setFavorites] = useState<string[]>(['PROP-CAR-101'])
  const [bookings, setBookings] = useState<Booking[]>(initialBookings)
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(initialNotifications)
  const [toast, setToast] = useState<ToastState>({
    message: '',
    visible: false,
    type: 'info',
  })

  useEffect(() => {
    async function loadPersistedSession() {
      try {
        const { accessToken } = await initApiClient()
        const storedUserProfile = await SecureStore.getItemAsync('userProfile')
        if (accessToken && storedUserProfile) {
          setUser(JSON.parse(storedUserProfile))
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

  useEffect(() => {
    if (authenticated) {
      syncBookings()
    } else {
      setBookings(initialBookings)
    }
  }, [authenticated, syncBookings])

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
        showToast(
          propertyTitle
            ? `Đã lưu: ${propertyTitle}`
            : 'Đã thêm vào danh sách yêu thích!',
          'success'
        )
      } else {
        showToast(
          propertyTitle
            ? `Đã bỏ lưu: ${propertyTitle}`
            : 'Đã xóa khỏi danh sách yêu thích!',
          'info'
        )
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
        const newBooking: Booking = {
          id: res._id || res.id || `BK-${Date.now()}`,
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
        // Fallback offline mock booking if API request fails
        const mockBooking: Booking = {
          id: `BK-${Date.now()}`,
          propertyId: draft.propertyId,
          propertyTitle: draft.propertyTitle,
          visitAt: draft.visitAt,
          method: draft.method,
          status: 'pending',
          consultant: 'Đang phân công',
        }
        setBookings(current => [mockBooking, ...current])
        return mockBooking
      }
    }

    return {
      user,
      authenticated,
      initializing: isInitializing,
      favorites,
      bookings,
      notifications,
      unreadCount: notifications.filter(item => !item.read).length,
      toast,
      showToast,
      hideToast,
      signIn: (profileData?: UserProfile): void => {
        if (profileData) {
          setUser(profileData)
          SecureStore.setItemAsync(
            'userProfile',
            JSON.stringify(profileData)
          ).catch(() => {})
        }
        setAuthenticated(true)
      },
      signOut: (): void => {
        setUser(profile)
        setAuthenticated(false)
        setAuthToken(null)
        setRefreshToken(null)
        SecureStore.deleteItemAsync('userProfile').catch(() => {})
        SecureStore.deleteItemAsync('accessToken').catch(() => {})
        SecureStore.deleteItemAsync('refreshToken').catch(() => {})
      },
      toggleFavorite,
      createBooking,
      markAllNotificationsRead: (): void => {
        setNotifications(current =>
          current.map(item => ({ ...item, read: true }))
        )
      },
    }
  }, [
    authenticated,
    bookings,
    favorites,
    isInitializing,
    notifications,
    user,
    toast,
  ])

  if (isInitializing) {
    return <></>
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
