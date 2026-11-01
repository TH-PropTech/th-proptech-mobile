import type {
  PropertyDetail,
  ProjectDetail,
  JourneyStep,
  Booking,
  Contract,
  Payment,
  BlockchainRecord,
  UserProfile,
  PropertyFilters,
  SurveyState,
  RecommendationResult,
  FeedbackResponse,
} from '@/domain/types'
import { normalizeFloorplanDesigns } from '@/features/apartment-floorplan/floorplan-design'
import type { FloorplanDesign } from '@/features/apartment-floorplan/floorplan-design'
import { getProjectById, projects } from './projects'
import { getPropertyById, properties } from './properties'
import {
  blockchainRecords,
  bookings,
  contracts,
  journeySteps,
  payments,
  profile,
  landlordJourneySteps,
  landlordBookings,
  landlordContracts,
  landlordPayments,
  landlordBlockchainRecords,
} from './rental'
import { apiClient } from '@/shared/api/api-client'

const AMENITY_MAP_TO_DB: Record<string, string> = {
  pool: 'Bể bơi',
  gym: 'Phòng gym',
  parking: 'Bãi đỗ xe',
  elevator: 'Thang máy',
  security: 'Bảo vệ 24/7',
  pets: 'Cho nuôi thú cưng',
  park: 'Công viên',
}

function resolveAfter<T>(value: T): Promise<T> {
  return Promise.resolve(value)
}

export const mobileRepository = {
  listProperties: async (
    filters?: PropertyFilters
  ): Promise<PropertyDetail[]> => {
    try {
      const queryParams = new URLSearchParams()
      queryParams.append('format', 'mobile')
      if (filters) {
        if (filters.query) queryParams.append('search', filters.query)
        if (filters.city) queryParams.append('city', filters.city)
        if (filters.maxPrice !== undefined)
          queryParams.append('maxPrice', String(filters.maxPrice))
        if (filters.bedrooms !== undefined)
          queryParams.append('bedrooms', String(filters.bedrooms))
        if (filters.onlyAvailable) queryParams.append('isVerified', 'true')
        if (filters.amenities && filters.amenities.length > 0) {
          const dbAmenities = filters.amenities.map(
            a => AMENITY_MAP_TO_DB[a] || a
          )
          queryParams.append('amenities', dbAmenities.join(','))
        }
      }
      const data = await apiClient.get<PropertyDetail[]>(
        `/apartments?${queryParams.toString()}`
      )
      if (data && Array.isArray(data) && data.length > 0) {
        return data
      }
      return properties
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(
        'Failed to fetch mobile properties from API, using mock:',
        err
      )
      return properties
    }
  },
  /** Thiết kế 3D đang bật của căn hộ; lỗi mạng/API trả danh sách rỗng (viewer dùng phong cách mặc định). */
  getApartmentDesigns: async (id: string): Promise<FloorplanDesign[]> => {
    try {
      const data = await apiClient.get<unknown>(
        `/apartments/${encodeURIComponent(id)}/designs`
      )
      return normalizeFloorplanDesigns(data)
    } catch {
      return []
    }
  },
  getProperty: async (id: string): Promise<PropertyDetail | undefined> => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await apiClient.get<any>(`/apartments/${id}?format=mobile`)
      if (data) {
        const mockFallback = getPropertyById(id)
        const images360 =
          data.images360 &&
          Array.isArray(data.images360) &&
          data.images360.length > 0
            ? data.images360
            : mockFallback?.images360 || [
                'https://res.cloudinary.com/dehsnaot1/image/upload/v1781535852/khach360_qchdyn.png',
                'https://res.cloudinary.com/dehsnaot1/image/upload/v1781535875/ngu360_blmllu.png',
                'https://res.cloudinary.com/dehsnaot1/image/upload/v1781535870/wc360_trstwe.png',
                'https://res.cloudinary.com/dehsnaot1/image/upload/v1781535864/bep360_ehr4pr.png',
                'https://res.cloudinary.com/dehsnaot1/image/upload/v1781535871/bancong360_hq44xx.png',
              ]

        return {
          ...data,
          images360,
        }
      }
      return getPropertyById(id)
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(
        `Failed to fetch mobile property ${id} from API, using mock:`,
        err
      )
      return getPropertyById(id)
    }
  },
  listProjects: async (filters?: PropertyFilters): Promise<ProjectDetail[]> => {
    try {
      const queryParams = new URLSearchParams()
      if (filters) {
        if (filters.query) queryParams.append('search', filters.query)
        if (filters.city) queryParams.append('city', filters.city)
        if (filters.maxPrice !== undefined)
          queryParams.append('maxPrice', String(filters.maxPrice))
        if (filters.bedrooms !== undefined)
          queryParams.append('bedrooms', String(filters.bedrooms))
        if (filters.amenities && filters.amenities.length > 0) {
          const dbAmenities = filters.amenities.map(
            a => AMENITY_MAP_TO_DB[a] || a
          )
          queryParams.append('amenities', dbAmenities.join(','))
        }
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await apiClient.get<any[]>(
        `/projects?${queryParams.toString()}`
      )
      if (data && Array.isArray(data) && data.length > 0) {
        return data.map(item => ({
          id: item.id || item._id,
          title: item.name,
          developer: item.investor,
          location: item.location,
          scale: 'N/A',
          priceRange: 'Đang cập nhật',
          status: 'Đang vận hành',
          description: item.description,
          image:
            item.images?.[0] ||
            'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=85',
          amenities: item.amenities || [],
          features: [],
          units: [],
        }))
      }
      return projects
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('Failed to fetch mobile projects from API, using mock:', err)
      return projects
    }
  },
  getProject: (id: string): Promise<ProjectDetail | undefined> =>
    resolveAfter(getProjectById(id)),
  getJourney: (): Promise<{
    steps: JourneyStep[]
    bookings: Booking[]
    contracts: Contract[]
    payments: Payment[]
    blockchainRecords: BlockchainRecord[]
  }> =>
    resolveAfter({
      steps: journeySteps,
      bookings,
      contracts,
      payments,
      blockchainRecords,
    }),
  getLandlordJourney: (): Promise<{
    steps: JourneyStep[]
    bookings: Booking[]
    contracts: Contract[]
    payments: Payment[]
    blockchainRecords: BlockchainRecord[]
  }> =>
    resolveAfter({
      steps: landlordJourneySteps,
      bookings: landlordBookings,
      contracts: landlordContracts,
      payments: landlordPayments,
      blockchainRecords: landlordBlockchainRecords,
    }),
  getProfile: (): Promise<UserProfile> => resolveAfter(profile),
  getMyListings: async (): Promise<PropertyDetail[]> => {
    try {
      const data = await apiClient.get<PropertyDetail[]>(
        '/apartments/my-listings'
      )
      return data || []
    } catch (err) {
      console.warn(
        'Failed to fetch landlord listings, returning empty mock:',
        err
      )
      return []
    }
  },
  createApartment: async (
    data: Record<string, unknown>
  ): Promise<PropertyDetail> => {
    return apiClient.post<PropertyDetail>('/apartments', data)
  },
  uploadApartmentImages: async (formData: FormData): Promise<string[]> => {
    const res = await apiClient.post<{ urls: string[] }>(
      '/apartments/upload',
      formData
    )
    return res?.urls || []
  },
  renewApartment: async (id: string): Promise<PropertyDetail> => {
    return apiClient.patch<PropertyDetail>(`/apartments/${id}/renew`, {})
  },
  resubmitApartment: async (
    id: string,
    data: Record<string, unknown>
  ): Promise<PropertyDetail> => {
    return apiClient.patch<PropertyDetail>(`/apartments/${id}/resubmit`, data)
  },
  getRecommendations: async (
    survey: SurveyState
  ): Promise<RecommendationResult[]> => {
    return apiClient.post<RecommendationResult[]>(
      '/recommendations/recommend',
      survey
    )
  },
  sendFeedback: async (
    feedback: Record<string, unknown>
  ): Promise<FeedbackResponse> => {
    return apiClient.post<FeedbackResponse>(
      '/recommendations/feedback',
      feedback
    )
  },
  /** Returns `null` on request failure so callers can tell "failed" from "empty". */
  listFavorites: async (): Promise<string[] | null> => {
    try {
      const data = await apiClient.get<
        | (string | { id?: string; _id?: string; apartmentId?: string })[]
        | {
            items?: (
              | string
              | { id?: string; _id?: string; apartmentId?: string }
            )[]
            favorites?: (
              | string
              | { id?: string; _id?: string; apartmentId?: string }
            )[]
          }
      >('/favorites?limit=100')
      if (Array.isArray(data)) {
        return data
          .map(item =>
            typeof item === 'string'
              ? item
              : item.apartmentId || item.id || item._id
          )
          .filter((id): id is string => Boolean(id))
      }
      if (data && typeof data === 'object') {
        const list = Array.isArray(data.items)
          ? data.items
          : Array.isArray(data.favorites)
            ? data.favorites
            : []
        return list
          .map(item =>
            typeof item === 'string'
              ? item
              : item.apartmentId || item.id || item._id
          )
          .filter((id): id is string => Boolean(id))
      }
      return []
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('Failed to list favorites from API:', err)
      return null
    }
  },
  addFavorite: async (apartmentId: string): Promise<boolean> => {
    try {
      await apiClient.post(`/favorites/${encodeURIComponent(apartmentId)}`, {})
      return true
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(`Failed to add favorite ${apartmentId}:`, err)
      return false
    }
  },
  removeFavorite: async (apartmentId: string): Promise<boolean> => {
    try {
      await apiClient.delete(`/favorites/${encodeURIComponent(apartmentId)}`)
      return true
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(`Failed to remove favorite ${apartmentId}:`, err)
      return false
    }
  },
  syncFavorites: async (apartmentIds: string[]): Promise<string[]> => {
    try {
      const res = await apiClient.post<
        | (string | { id?: string; _id?: string; apartmentId?: string })[]
        | {
            items?: (
              | string
              | { id?: string; _id?: string; apartmentId?: string }
            )[]
            favorites?: (
              | string
              | { id?: string; _id?: string; apartmentId?: string }
            )[]
          }
      >('/favorites/sync', { apartmentIds })
      if (Array.isArray(res)) {
        return res
          .map(item =>
            typeof item === 'string'
              ? item
              : item.apartmentId || item.id || item._id
          )
          .filter((id): id is string => Boolean(id))
      }
      if (res && typeof res === 'object') {
        const list = Array.isArray(res.favorites)
          ? res.favorites
          : Array.isArray(res.items)
            ? res.items
            : null
        if (list) {
          return list
            .map(item =>
              typeof item === 'string'
                ? item
                : item.apartmentId || item.id || item._id
            )
            .filter((id): id is string => Boolean(id))
        }
      }
      return apartmentIds
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('Failed to sync favorites with API:', err)
      return apartmentIds
    }
  },
  clearFavorites: async (): Promise<boolean> => {
    try {
      await apiClient.delete('/favorites')
      return true
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('Failed to clear favorites on API:', err)
      return false
    }
  },
}
