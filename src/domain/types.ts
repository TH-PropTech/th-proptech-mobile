export type PropertyStatus =
  | 'available'
  | 'pending'
  | 'updating'
  | 'rejected'
  | 'expired'

export type AmenityKey =
  | 'pool'
  | 'gym'
  | 'parking'
  | 'elevator'
  | 'security'
  | 'pets'
  | 'park'

export type RentalPackageDuration = 1 | 3 | 6 | 12 | 24

export interface RentalPackage {
  packageId: string
  version: number
  durationMonths: RentalPackageDuration
  monthlyRent: number
  depositPolicy:
    | { type: 'MONTHS_OF_RENT'; months: number }
    | { type: 'FIXED_AMOUNT'; amount: number }
  resolvedDepositAmount: number
  /** Phần cọc giữ chỗ trả khi đặt; phần còn lại là `resolvedSecurityTopUpAmount`. */
  resolvedHoldingDepositAmount?: number
  resolvedSecurityTopUpAmount?: number
  settlementPolicy?: { defaultPaymentCycle: 1 | 3 | 6 }
  resolvedPrepaidRentMonths?: number
  resolvedPrepaidRentAmount?: number
  /** Điều khoản hợp đồng do chủ nhà đặt; vắng mặt = gói cũ (1 / 0 / 30 / không có). */
  paymentDay?: number
  latePenaltyRate?: number
  terminationNoticeDays?: number
  customClauses?: string
  status: 'active' | 'inactive'
}

export interface PropertySummary {
  id: string
  title: string
  projectName: string
  location: string
  city: string
  priceMonthly: number
  area: number
  bedrooms: number
  bathrooms: number
  status: PropertyStatus
  verified: boolean
  image: string
  amenities: AmenityKey[]
  /** Derived from deposits and contracts; `status` alone is only the listing moderation state. */
  rentalAvailabilityStatus?:
    | 'available'
    | 'reserved'
    | 'deposit-paid'
    | 'rented'
  rentalAvailabilityLabel?: string
}

export interface PropertyDetail extends PropertySummary {
  category: string
  description: string
  address: string
  district?: string
  ward?: string
  direction: string
  balconyDirection: string
  furniture: string
  moveInTime: string
  electricity: string
  water: string
  internet: string
  gallery: string[]
  images360?: string[]
  rejectedReason?: string | null
  submittedAt?: string | null
  approvedAt?: string | null
  expiresAt?: string | null
  landlord?: {
    id: string
    fullName: string
    email: string
    phone: string
    avatar: string
    kycStatus: string
  } | null
  pricingMode?: 'packages' | 'legacy'
  pricingRevision?: number
  rentalPackages?: RentalPackage[]
}

export interface PropertyFilters {
  query?: string | undefined
  city?: string | undefined
  maxPrice?: number | undefined
  bedrooms?: number | undefined
  onlyAvailable?: boolean | undefined
  amenities?: string[] | undefined
}

export interface ProjectUnit {
  id: string
  name: string
  bedrooms: number
  area: number
  priceMonthly: number
  floor: string
  block: string
  view: string
}

export type JourneyStatus = 'completed' | 'current' | 'upcoming'

export interface JourneyStep {
  id: string
  label: string
  status: JourneyStatus
  description?: string
  /** Hạn hoàn thành của bước (ISO); dùng để hiện "Đã quá hạn". */
  dueAt?: string
  proofHash?: string
}

export interface Booking {
  id: string
  propertyId: string
  propertyTitle: string
  visitAt: string
  method: 'onsite' | 'video'
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'completed'
  consultant: string
}

export interface Contract {
  id: string
  /** Mã hợp đồng hiển thị cho người dùng (contractCode). */
  code?: string
  propertyTitle: string
  monthlyRent: number
  deposit: number
  status: 'awaiting-signature' | 'active'
  signedByTenant: boolean
  blockchainAddress?: string
}

export interface Payment {
  id: string
  title: string
  amount: number
  dueDate: string
  status: 'paid' | 'due' | 'processing'
  method?: string
  transactionHash?: string
}

export interface BlockchainRecord {
  id: string
  event: string
  timestamp: string
  hash: string
  status: 'verified' | 'pending'
}

export interface UserProfile {
  id?: string
  fullName: string
  email: string
  phone: string
  kycStatus: 'not-started' | 'pending' | 'verified'
  roles?: string[]
}

/** Nhu cầu thuê nhà người dùng gửi lên để lưu (ghi đè bản cũ). */
export interface RentalNeedsInput {
  /** Ngân sách thuê mỗi tháng (VND). */
  monthlyBudget: number
  /** Tỉnh/Thành mong muốn (địa chỉ 2 cấp mới). */
  city: string
  /** Phường mong muốn; chuỗi rỗng = bất kỳ phường nào. */
  ward: string
  bedrooms: number
  needsGym: boolean
  needsParking: boolean
}

/** Nhu cầu thuê đã lưu trên server. */
export interface RentalNeeds extends RentalNeedsInput {
  /** ISO time của lần lưu gần nhất. */
  updatedAt: string
}

/** Tỉnh/Thành đang có căn hộ trống, kèm các Phường. */
export interface RecommendationLocation {
  city: string
  count: number
  wards: { name: string; count: number }[]
}

/** Căn hộ được gợi ý theo nhu cầu đã lưu. */
export interface PersonalRecommendationItem {
  id: string
  name: string
  /** Nhãn khu vực đã ghép sẵn: "Phường X, TP. Hồ Chí Minh". */
  district: string
  city: string
  ward: string
  rent_price: number
  rooms: number
  image_url?: string
  /** Tối đa 2 lý do ngắn. */
  reasons: string[]
}

export interface PersonalRecommendations {
  hasNeeds: boolean
  /** Kết quả gần với nhu cầu (đã nới điều kiện giá). */
  relaxed: boolean
  items: PersonalRecommendationItem[]
}
