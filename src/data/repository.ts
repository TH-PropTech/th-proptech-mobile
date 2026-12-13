import type {
  PropertyDetail,
  UserProfile,
  PropertyFilters,
  RecommendationLocation,
  RentalNeeds,
  RentalNeedsInput,
  PersonalRecommendations,
} from '@/domain/types'
import type { LandlordListing } from '@/domain/landlord-listing'
import { normalizeFloorplanDesigns } from '@/features/apartment-floorplan/floorplan-design'
import type { FloorplanDesign } from '@/features/apartment-floorplan/floorplan-design'
import { getPropertyById, properties } from './properties'
import { profile } from './rental'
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

export interface PropertyPageOptions {
  page?: number
  limit?: number
}

export interface PropertyPageResult {
  items: PropertyDetail[]
  total: number | null
}

function buildPropertyQueryParams(
  filters?: PropertyFilters,
  pagination?: PropertyPageOptions
): URLSearchParams {
  const queryParams = new URLSearchParams()
  queryParams.append('format', 'mobile')
  if (pagination?.page !== undefined) {
    queryParams.append('page', String(pagination.page))
  }
  if (pagination?.limit !== undefined) {
    queryParams.append('limit', String(pagination.limit))
  }
  if (filters) {
    if (filters.query) queryParams.append('search', filters.query)
    if (filters.city) queryParams.append('city', filters.city)
    if (filters.maxPrice !== undefined)
      queryParams.append('maxPrice', String(filters.maxPrice))
    if (filters.bedrooms !== undefined)
      queryParams.append('bedrooms', String(filters.bedrooms))
    if (filters.onlyAvailable) {
      queryParams.append('onlyAvailable', 'true')
    }
    if (filters.amenities && filters.amenities.length > 0) {
      const dbAmenities = filters.amenities.map(a => AMENITY_MAP_TO_DB[a] || a)
      queryParams.append('amenities', dbAmenities.join(','))
    }
  }
  return queryParams
}

export const mobileRepository = {
  listPropertiesPage: async (
    filters?: PropertyFilters,
    options: PropertyPageOptions = {}
  ): Promise<PropertyPageResult> => {
    const queryParams = buildPropertyQueryParams(filters, options)
    const { data, headers } = await apiClient.getWithMeta<PropertyDetail[]>(
      `/apartments?${queryParams.toString()}`
    )
    const items = Array.isArray(data) ? data : []
    const rawTotal =
      headers?.get?.('X-Total-Count') ?? headers?.get?.('x-total-count')
    const parsedTotal =
      rawTotal !== null && rawTotal !== undefined && rawTotal.trim() !== ''
        ? Number(rawTotal)
        : NaN
    const total =
      Number.isFinite(parsedTotal) && parsedTotal >= 0 ? parsedTotal : null
    return { items, total }
  },

  listProperties: async (
    filters?: PropertyFilters
  ): Promise<PropertyDetail[]> => {
    try {
      const queryParams = buildPropertyQueryParams(filters)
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
        // Chỉ dùng ảnh 360 thật của căn hộ; không có thì để trống để ẩn nút VR.
        const images360: string[] =
          Array.isArray(data.images360) && data.images360.length > 0
            ? data.images360
            : []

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
  getProfile: (): Promise<UserProfile> => resolveAfter(profile),
  /** Lỗi request được ném ra để màn hình hiển thị thông báo lỗi. */
  getMyListings: async (): Promise<LandlordListing[]> => {
    const data = await apiClient.get<LandlordListing[]>(
      '/apartments/my-listings?format=landlord'
    )
    return data || []
  },
  createApartment: async (
    data: Record<string, unknown>
  ): Promise<PropertyDetail> => {
    return apiClient.post<PropertyDetail>('/apartments', data)
  },
  uploadApartmentImages: async (formData: FormData): Promise<string[]> => {
    const res = await apiClient.post<{ urls: string[] }>(
      '/apartments/upload',
      formData,
      { timeoutMs: 90000 }
    )
    return res?.urls || []
  },
  resubmitApartment: async (
    id: string,
    data: Record<string, unknown>
  ): Promise<PropertyDetail> => {
    return apiClient.patch<PropertyDetail>(`/apartments/${id}/resubmit`, data)
  },
  /** Gợi ý theo nhu cầu thuê đã lưu của người dùng đăng nhập. */
  getMyRecommendations: async (
    limit: number
  ): Promise<PersonalRecommendations> => {
    return apiClient.get<PersonalRecommendations>(
      `/recommendations/me?limit=${limit}`
    )
  },
  getRecommendationLocations: async (): Promise<RecommendationLocation[]> => {
    return apiClient.get<RecommendationLocation[]>('/recommendations/locations')
  },
  /** `null` khi người dùng chưa lưu nhu cầu. */
  getRentalNeeds: async (): Promise<RentalNeeds | null> => {
    return apiClient.get<RentalNeeds | null>('/users/me/rental-needs')
  },
  /** Ghi đè toàn bộ nhu cầu đã lưu. */
  saveRentalNeeds: async (input: RentalNeedsInput): Promise<RentalNeeds> => {
    return apiClient.put<RentalNeeds>('/users/me/rental-needs', input)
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
