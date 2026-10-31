import { ActiveSession, NotificationChannels } from './tab-security'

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
