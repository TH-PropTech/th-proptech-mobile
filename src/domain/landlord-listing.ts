/** Trạng thái bài đăng theo schema căn hộ của backend. */
export type ListingStatus =
  | 'pending'
  | 'available'
  | 'rejected'
  | 'expired'
  | 'unavailable'
  | 'rented'
  | 'updating'

/** Item trả về từ `GET /apartments/my-listings?format=landlord` (giá VND, diện tích m²). */
export interface LandlordListing {
  id: string
  title: string
  category?: string
  description?: string
  ownershipCertificate?: string | null
  location: string
  city?: string
  district?: string
  ward?: string
  street?: string
  address?: string
  priceMonthly: number
  area: number
  bedrooms?: number
  maxOccupants?: number | null
  bathrooms?: number
  direction?: string
  balconyDirection?: string
  furniture?: string
  moveInTime?: string
  electricity?: string
  water?: string
  internet?: string
  gallery: string[]
  images360?: string[]
  vrUrl?: string
  amenities?: string[]
  status: ListingStatus
  rejectedReason: string | null
  submittedAt?: string | null
  approvedAt?: string | null
  expiresAt: string | null
  projectName?: string
  projectId?: string | null
  rentalPackages?: Record<string, unknown>[]
}
