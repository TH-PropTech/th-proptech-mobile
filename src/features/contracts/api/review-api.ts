import { apiClient } from '@/shared/api/api-client'

export interface ReviewRatings {
  responsiveness: number
  quality: number
  maintenance: number
  commitment: number
}

export interface ApartmentReview {
  id: string
  authorName: string
  ratings: ReviewRatings
  overall: number
  comment: string
  createdAt: string
}

export interface ApartmentReviewList {
  items: ApartmentReview[]
  count: number
  averages: (ReviewRatings & { overall: number }) | null
}

export const RATING_LABELS: Record<keyof ReviewRatings, string> = {
  responsiveness: 'Mức độ phản hồi',
  quality: 'Chất lượng căn hộ',
  maintenance: 'Hỗ trợ bảo trì',
  commitment: 'Thực hiện cam kết',
}

export const RATING_KEYS = Object.keys(RATING_LABELS) as (keyof ReviewRatings)[]

export const getApartmentReviews = (
  apartmentId: string
): Promise<ApartmentReviewList> =>
  apiClient.get<ApartmentReviewList>(
    `/apartments/${encodeURIComponent(apartmentId)}/reviews`
  )

export const getContractReview = (
  contractId: string
): Promise<ApartmentReview | null> =>
  apiClient.get<ApartmentReview | null>(
    `/contracts/${encodeURIComponent(contractId)}/review`
  )

export const createContractReview = (
  contractId: string,
  input: { ratings: ReviewRatings; comment: string }
): Promise<ApartmentReview> =>
  apiClient.post<ApartmentReview>(
    `/contracts/${encodeURIComponent(contractId)}/review`,
    input
  )
