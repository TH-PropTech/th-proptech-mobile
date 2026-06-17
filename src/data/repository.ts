import type {
  PropertyDetail,
  ProjectDetail,
  JourneyStep,
  Booking,
  Contract,
  Payment,
  BlockchainRecord,
  UserProfile,
  BuildingDetail,
} from '@/domain/types'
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

function resolveAfter<T>(value: T): Promise<T> {
  return Promise.resolve(value)
}

export const mobileRepository = {
  listProperties: async (): Promise<PropertyDetail[]> => {
    try {
      const data = await apiClient.get<PropertyDetail[]>(
        '/apartments?format=mobile'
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
  getProperty: async (id: string): Promise<PropertyDetail | undefined> => {
    try {
      const data = await apiClient.get<PropertyDetail>(
        `/apartments/${id}?format=mobile`
      )
      if (data) {
        return data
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
  listProjects: async (): Promise<ProjectDetail[]> => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await apiClient.get<any[]>('/projects')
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
  listBuildings: async (projectId?: string): Promise<BuildingDetail[]> => {
    try {
      const path = projectId
        ? `/buildings?projectId=${projectId}`
        : '/buildings'
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await apiClient.get<any[]>(path)
      if (data && Array.isArray(data)) {
        return data.map(item => ({
          ...item,
          id: item.id || item._id?.toString() || item._id,
        }))
      }
      return []
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(`Failed to fetch buildings for project ${projectId}:`, err)
      return []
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
}
