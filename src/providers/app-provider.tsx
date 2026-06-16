import { createContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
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

export interface AppContextValue {
  user: UserProfile
  authenticated: boolean
  favorites: string[]
  bookings: Booking[]
  notifications: NotificationItem[]
  unreadCount: number
  signIn: (profileData?: UserProfile) => void
  signOut: () => void
  toggleFavorite: (propertyId: string) => void
  createBooking: (draft: BookingDraft) => Booking
  markAllNotificationsRead: () => void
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

  const value = useMemo<AppContextValue>(() => {
    const toggleFavorite = (propertyId: string): void => {
      setFavorites(current =>
        current.includes(propertyId)
          ? current.filter(id => id !== propertyId)
          : [...current, propertyId]
      )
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
  }, [authenticated, bookings, favorites, notifications, user])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
