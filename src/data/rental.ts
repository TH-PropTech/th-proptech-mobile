import type {
  BlockchainRecord,
  Booking,
  Contract,
  JourneyStep,
  NotificationItem,
  Payment,
  UserProfile,
} from '@/domain/types'

export const profile: UserProfile = {
  fullName: 'Nguyễn Minh Anh',
  email: 'minhanh@example.com',
  phone: '0912 345 678',
  citizenId: '001234567890',
  kycStatus: 'verified',
}

export const journeySteps: JourneyStep[] = [
  {
    id: 'kyc',
    label: 'Định danh KYC',
    status: 'completed',
    description: 'Hồ sơ đã được đối soát.',
    proofHash: '0x4f12b9a88d72c41e',
  },
  {
    id: 'visit',
    label: 'Xem căn hộ',
    status: 'completed',
    description: 'Lịch xem nhà đã hoàn tất.',
    proofHash: '0x7e319adc9021ba44',
  },
  {
    id: 'deposit',
    label: 'Đặt cọc',
    status: 'current',
    description: 'Thanh toán cọc giữ chỗ trước 18/06/2026.',
  },
  {
    id: 'contract',
    label: 'Ký hợp đồng',
    status: 'upcoming',
    description: 'Hợp đồng mở sau khi xác nhận cọc.',
  },
  {
    id: 'payment',
    label: 'Thanh toán',
    status: 'upcoming',
    description: 'Theo dõi hóa đơn tiền thuê hàng tháng.',
  },
]

export const bookings: Booking[] = [
  {
    id: 'BK-2026-0612',
    propertyId: 'PROP-CAR-101',
    propertyTitle: 'Vinhomes Central Park 2PN',
    visitAt: '09:30, 13/06/2026',
    method: 'onsite',
    status: 'confirmed',
    consultant: 'Trần Hoài Nam',
  },
]

export const contracts: Contract[] = [
  {
    id: 'CTR-2026-0048',
    propertyTitle: 'Vinhomes Central Park 2PN',
    landlord: 'Công ty TNHH Central Home',
    startDate: '01/07/2026',
    endDate: '30/06/2027',
    monthlyRent: 18_000_000,
    deposit: 36_000_000,
    status: 'awaiting-signature',
    signedByTenant: false,
    blockchainAddress: '0x8f319a9213cd990112d430a0be1c',
  },
]

export const payments: Payment[] = [
  {
    id: 'PAY-DEP-0048',
    title: 'Tiền cọc giữ chỗ',
    amount: 18_000_000,
    dueDate: '18/06/2026',
    status: 'due',
  },
  {
    id: 'PAY-VISIT-0612',
    title: 'Phí xác nhận lịch xem',
    amount: 0,
    dueDate: '12/06/2026',
    status: 'paid',
    method: 'Miễn phí',
    transactionHash: '0x7e319adc9021ba44',
  },
]

export const blockchainRecords: BlockchainRecord[] = [
  {
    id: 'LOG-001',
    event: 'KYC_VERIFIED',
    timestamp: '10:21, 10/06/2026',
    hash: '0x4f12b9a88d72c41e7aa2206b7d1929f1',
    status: 'verified',
  },
  {
    id: 'LOG-002',
    event: 'TOUR_CONFIRMED',
    timestamp: '15:08, 12/06/2026',
    hash: '0x7e319adc9021ba44912f6a1c00521b99',
    status: 'verified',
  },
  {
    id: 'LOG-003',
    event: 'DEPOSIT_REQUESTED',
    timestamp: '15:11, 12/06/2026',
    hash: 'Đang chờ giao dịch',
    status: 'pending',
  },
]

export const initialNotifications: NotificationItem[] = [
  {
    id: 'noti-1',
    title: 'Lịch xem nhà đã được xác nhận',
    message: 'Tư vấn viên Trần Hoài Nam sẽ gặp bạn lúc 09:30 ngày 13/06.',
    createdAt: '5 phút trước',
    read: false,
    type: 'booking',
  },
  {
    id: 'noti-2',
    title: 'Yêu cầu đặt cọc mới',
    message: 'Khoản cọc giữ chỗ 18.000.000đ cần hoàn tất trước 18/06/2026.',
    createdAt: '1 giờ trước',
    read: false,
    type: 'payment',
  },
  {
    id: 'noti-3',
    title: 'KYC đã xác minh',
    message: 'Danh tính của bạn đã được xác thực và ghi nhận bằng mã băm.',
    createdAt: '2 ngày trước',
    read: true,
    type: 'system',
  },
]

export const landlordJourneySteps: JourneyStep[] = [
  {
    id: 'kyc',
    label: 'Định danh KYC',
    status: 'completed',
    description: 'Hồ sơ chủ sở hữu đã được đối soát.',
    proofHash: '0x4f12b9a88d72c41e',
  },
  {
    id: 'listing',
    label: 'Tin đăng căn hộ',
    status: 'completed',
    description: 'Căn hộ đã được xác thực sở hữu và đăng tin.',
    proofHash: '0x5b319adc9021ba44',
  },
  {
    id: 'booking',
    label: 'Duyệt lịch hẹn',
    status: 'current',
    description: 'Có lịch hẹn mới từ khách thuê cần phê duyệt.',
  },
  {
    id: 'deposit',
    label: 'Nhận cọc',
    status: 'upcoming',
    description: 'Khách thuê chuyển cọc giữ chỗ qua Escrow.',
  },
  {
    id: 'contract',
    label: 'Ký hợp đồng',
    status: 'upcoming',
    description: 'Soạn hợp đồng và thực hiện ký số hai bên.',
  },
]

export const landlordBookings: Booking[] = [
  {
    id: 'BK-LAND-2026',
    propertyId: 'PROP-CAR-101',
    propertyTitle: 'Vinhomes Central Park 2PN',
    visitAt: '14:00, 15/06/2026',
    method: 'onsite',
    status: 'pending',
    consultant: 'Trần Hoài Nam',
  },
]

export const landlordContracts: Contract[] = [
  {
    id: 'CTR-LAND-0048',
    propertyTitle: 'Vinhomes Central Park 2PN',
    landlord: 'Nguyễn Minh Anh (Bạn)',
    startDate: '01/07/2026',
    endDate: '30/06/2027',
    monthlyRent: 18_000_000,
    deposit: 36_000_000,
    status: 'awaiting-signature',
    signedByTenant: false,
    blockchainAddress: '0x9924a9213cd990112d430a0be1c',
  },
]

export const landlordPayments: Payment[] = [
  {
    id: 'PAY-LAND-DEP',
    title: 'Nhận cọc giữ chỗ (Escrow)',
    amount: 18_000_000,
    dueDate: '15/06/2026',
    status: 'due',
  },
]

export const landlordBlockchainRecords: BlockchainRecord[] = [
  {
    id: 'LOG-L-001',
    event: 'KYC_LANDLORD_VERIFIED',
    timestamp: '10:21, 10/06/2026',
    hash: '0x4f12b9a88d72c41e7aa2206b7d1929f1',
    status: 'verified',
  },
  {
    id: 'LOG-L-002',
    event: 'PROPERTY_TOKENIZED',
    timestamp: '11:00, 11/06/2026',
    hash: '0x5b319adc9021ba44912f6a1c00521b89',
    status: 'verified',
  },
]

