import type { MobileContract } from '@/features/contracts/api/contracts-api'

export type ProfileDataStatus = 'loading' | 'error' | 'ready'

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

export interface Property {
  id: string
  name: string
  status: 'Đang thuê' | 'Đang chờ cọc' | 'Trống'
  code: string
  price: number
}

export interface BlockchainLog {
  id: string
  event: string
  timestamp: string
  hash: string
  status: 'verified' | 'pending'
}

export interface RentalBill {
  id: string
  title: string
  dueDate: string
  amount: number
  status: 'paid' | 'unpaid'
  txHash?: string
  contractCode?: string
}

export interface MaintenanceTicket {
  id: string
  title: string
  description: string
  status: 'pending' | 'processing' | 'completed'
  createdAt: string
  cost?: number
}

export type ProfileTab =
  | 'progress'
  | 'handbook'
  | 'bills'
  | 'maintenance'
  | 'blockchain'
  | 'security'

export interface UseProfileStateResult {
  role: 'tenant' | 'landlord'
  activeTab: ProfileTab
  setActiveTab: React.Dispatch<React.SetStateAction<ProfileTab>>
  expandedLogId: string | null
  setExpandedLogId: React.Dispatch<React.SetStateAction<string | null>>
  isKycVerified: boolean
  cccdUploaded: boolean
  status: ProfileDataStatus
  errorMessage: string | null
  retry: () => void
  contracts: MobileContract[]
  activeContract: MobileContract | null
  firstMonthPaid: boolean
  maintenanceTickets: MaintenanceTicket[]
  newTicketTitle: string
  setNewTicketTitle: React.Dispatch<React.SetStateAction<string>>
  newTicketDesc: string
  setNewTicketDesc: React.Dispatch<React.SetStateAction<string>>
  blockchainLogs: BlockchainLog[]
  bills: RentalBill[]
  hasPasskey: boolean
  setHasPasskey: React.Dispatch<React.SetStateAction<boolean>>
  activeSessions: ActiveSession[]
  setActiveSessions: React.Dispatch<React.SetStateAction<ActiveSession[]>>
  notifChannels: NotificationChannels
  setNotifChannels: React.Dispatch<React.SetStateAction<NotificationChannels>>
  handleKycUpload: () => void
  handleVerifyKyc: () => void
  handleNewMaintenanceTicket: () => void
  handleApproveTicket: (id: string) => void
  handleRoleChange: (newRole: 'tenant' | 'landlord') => void
  handleSignOut: (signOutFn: () => void) => void
  handleToggleLogExpand: (id: string) => void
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
