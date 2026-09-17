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
  projectId?: string
  buildingId?: string
  buildingName?: string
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
  rentalAvailabilityStatus?:
    | 'available'
    | 'reserved'
    | 'deposit-paid'
    | 'rented'
  rentalAvailabilityLabel?: string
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

export interface ProjectDetail {
  id: string
  title: string
  developer: string
  location: string
  scale: string
  priceRange: string
  status: string
  description: string
  image: string
  amenities: string[]
  features: { label: string; value: string }[]
  units: ProjectUnit[]
}

export type JourneyStatus = 'completed' | 'current' | 'upcoming'

export interface JourneyStep {
  id: string
  label: string
  status: JourneyStatus
  description?: string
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
  propertyTitle: string
  landlord: string
  startDate: string
  endDate: string
  monthlyRent: number
  deposit: number
  status: 'awaiting-signature' | 'active'
  signedByTenant: boolean
  blockchainAddress: string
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

export interface NotificationItem {
  id: string
  title: string
  message: string
  createdAt: string
  read: boolean
  type: 'booking' | 'contract' | 'payment' | 'system'
}

export interface UserProfile {
  id?: string
  fullName: string
  email: string
  phone: string
  kycStatus: 'not-started' | 'pending' | 'verified'
  role?: string
  roles?: string[]
}

export interface BuildingDetail {
  id: string
  name: string
  projectId: string | null
  projectName: string | null
  description?: string
  floorsCount?: number
  location?: string
  city?: string
  district?: string
  amenities: string[]
  images: string[]
  images360: string[]
}

export interface SurveyState {
  age: number
  income: number
  preferred_district: string
  rooms: number
  has_gym: boolean
  has_parking: boolean
}

export interface RecommendationContribution {
  finance: number
  location: number
  demographics: number
  amenities: number
}

export interface RecommendationResult {
  id: string | number
  name: string
  district: string
  rent_price: number
  rooms: number
  has_gym: boolean
  has_parking: boolean
  image_url?: string
  match_score: number
  reasons: string[]
  confidence: 'Cao' | 'Trung bình' | 'Thấp'
  contributions: RecommendationContribution
}

export interface FeedbackResponse {
  status: string
  message: string
}
