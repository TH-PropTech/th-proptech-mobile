export interface ActiveSession {
  id: string
  deviceLabel: string
  ipMasked?: string
  lastActiveAt?: string
  isCurrent?: boolean
  // Legacy fields for backward compatibility
  device?: string
  ip?: string
  location?: string
  lastActive?: string
}

export interface NotificationChannels {
  email: boolean
  push: boolean
  sms?: boolean
  telegram?: boolean
  zalo?: boolean
}

export type ProfileTab = 'handbook' | 'security'

export interface UseProfileStateResult {
  role: 'tenant' | 'landlord'
  activeTab: ProfileTab
  setActiveTab: React.Dispatch<React.SetStateAction<ProfileTab>>
  isKycVerified: boolean
  /** Tải lại phiên đăng nhập và tùy chọn thông báo (kéo để làm mới). */
  retry: () => Promise<void>
  hasPasskey: boolean
  setHasPasskey: React.Dispatch<React.SetStateAction<boolean>>
  activeSessions: ActiveSession[]
  setActiveSessions: React.Dispatch<React.SetStateAction<ActiveSession[]>>
  notifChannels: NotificationChannels
  setNotifChannels: React.Dispatch<React.SetStateAction<NotificationChannels>>
  handleRoleChange: (newRole: 'tenant' | 'landlord') => void
  handleSignOut: (signOutFn: () => void) => void
  handleRevokeSession: (sessionId: string) => Promise<void>
  handleToggleNotifChannel: (channel: 'email' | 'push') => Promise<void>
  handleEditProfile: (input: {
    fullName: string
    phone?: string
  }) => Promise<void>
}

export interface RecommendationItem {
  id: number
  name: string
  district: string
  rent_price: number
  rooms: number
  has_gym: boolean
  has_parking: boolean
  match_score: number
  confidence: string
  contributions: {
    location: number
    finance: number
    amenities: number
    demographics: number
  }
  reasons: string[]
}
