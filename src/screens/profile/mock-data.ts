import {
  Property,
  BlockchainLog,
  RentalBill,
  MaintenanceTicket,
  RecommendationItem,
} from './types'
import { ActiveSession, NotificationChannels } from './tab-security'

export const INITIAL_PROPERTIES: Property[] = [
  {
    id: 'prop-1',
    name: 'Vinhomes Central Park - Căn hộ #102',
    status: 'Đang thuê',
    code: 'CTR-2026-0048',
    price: 18000000,
  },
  {
    id: 'prop-2',
    name: 'Masteri Thảo Điền - Studio #204',
    status: 'Đang chờ cọc',
    code: 'CTR-2026-0112',
    price: 12000000,
  },
  {
    id: 'prop-3',
    name: 'Sunrise City - Căn hộ #403',
    status: 'Trống',
    code: 'CTR-2026-0250',
    price: 15000000,
  },
]

export const INITIAL_MAINTENANCE_TICKETS: MaintenanceTicket[] = [
  {
    id: 'TCK-001',
    title: 'Hỏng vòi nước nhà tắm',
    description: 'Vòi hoa sen bị rò rỉ nước liên tục gây lãng phí nước sạch.',
    status: 'completed',
    createdAt: '08/06/2026',
    cost: 250000,
  },
]

export const INITIAL_BLOCKCHAIN_LOGS: BlockchainLog[] = [
  {
    id: 'LOG-001',
    event: 'LEASE_DEPLOYED',
    timestamp: '10/06/2026 16:15',
    hash: '498abf10927e3d09a25b18920138d89f2c1e8aa2206b7d19c009d12d4109b8aef',
    status: 'verified',
  },
]

export const INITIAL_BILLS: RentalBill[] = [
  {
    id: 'BILL-DEP-001',
    title: 'Tiền đặt cọc giữ chỗ căn hộ',
    dueDate: '15/06/2026',
    amount: 18000000,
    status: 'unpaid',
  },
  {
    id: 'BILL-RENT-001',
    title: 'Tiền thuê nhà tháng 6/2026',
    dueDate: '05/07/2026',
    amount: 18000000,
    status: 'unpaid',
  },
]

export const INITIAL_ACTIVE_SESSIONS: ActiveSession[] = [
  {
    id: 's1',
    device: 'iPhone 15 Pro • Safari (Thiết bị này)',
    ip: '14.162.210.55',
    location: 'Bình Dương',
    lastActive: 'Đang hoạt động',
  },
  {
    id: 's2',
    device: 'Windows PC • Chrome',
    ip: '113.161.45.102',
    location: 'TP. Hồ Chí Minh',
    lastActive: '2 giờ trước',
  },
  {
    id: 's3',
    device: 'MacBook Pro • Chrome',
    ip: '27.79.155.8',
    location: 'TP. Hồ Chí Minh',
    lastActive: '3 ngày trước',
  },
]

export const INITIAL_NOTIF_CHANNELS: NotificationChannels = {
  email: true,
  sms: true,
  telegram: false,
  zalo: true,
  push: true,
}

export const FALLBACK_RECOMMENDATIONS: RecommendationItem[] = [
  {
    id: 1,
    name: 'Vinhomes Central Park',
    district: 'Bình Thạnh',
    rent_price: 18000000,
    rooms: 2,
    has_gym: true,
    has_parking: true,
    match_score: 92,
    confidence: '95.6%',
    contributions: {
      location: 95,
      finance: 90,
      amenities: 95,
      demographics: 90,
    },
    reasons: [
      'Khu vực Bình Thạnh đúng yêu cầu',
      'Giá 18tr tối ưu cho thu nhập',
      'Có Gym & Bãi đỗ xe',
    ],
  },
  {
    id: 2,
    name: 'Masteri Thảo Điền',
    district: 'Quận 2',
    rent_price: 22000000,
    rooms: 2,
    has_gym: true,
    has_parking: true,
    match_score: 76,
    confidence: '88.2%',
    contributions: {
      location: 60,
      finance: 70,
      amenities: 95,
      demographics: 80,
    },
    reasons: [
      'Khu vực Quận 2 lân cận',
      'Giá thuê chiếm 88% ngân sách',
      'Có Gym & Bãi đỗ xe',
    ],
  },
]
