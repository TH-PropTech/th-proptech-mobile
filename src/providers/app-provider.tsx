import { createContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Alert } from 'react-native'
import type { Booking, NotificationItem, UserProfile } from '@/domain/types'
import {
  bookings as initialBookings,
  initialNotifications,
  profile,
} from '@/data/rental'

interface BookingDraft {
  propertyId: string
  propertyTitle: string
  visitAt: string
  method: Booking['method']
}

export interface ToastState {
  message: string
  visible: boolean
  type: 'success' | 'info' | 'error'
}

export interface AppContextValue {
  user: UserProfile
  authenticated: boolean
  favorites: string[]
  bookings: Booking[]
  notifications: NotificationItem[]
  unreadCount: number
  signIn: (profileData?: UserProfile) => void
  signOut: () => void
  toggleFavorite: (propertyId: string, propertyTitle?: string) => void
  createBooking: (draft: BookingDraft) => Booking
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

    const createBooking = (draft: BookingDraft): Booking => {
      const booking: Booking = {
        id: `BK-${Date.now()}`,
        propertyId: draft.propertyId,
        propertyTitle: draft.propertyTitle,
        visitAt: draft.visitAt,
        method: draft.method,
        status: 'pending',
        consultant: 'Đang phân công',
      }
      setBookings(current => [booking, ...current])
      return booking
    }

    return {
      user,
      authenticated,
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
        }
        setAuthenticated(true)
      },
      signOut: (): void => {
        setUser(profile)
        setAuthenticated(false)
      },
      toggleFavorite,
      createBooking,
      markAllNotificationsRead: (): void => {
        setNotifications(current =>
          current.map(item => ({ ...item, read: true }))
        )
      },
    }
  }, [authenticated, bookings, favorites, notifications, user, toast])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
