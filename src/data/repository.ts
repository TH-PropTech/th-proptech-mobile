import type {
  PropertyDetail,
  ProjectDetail,
  JourneyStep,
  Booking,
  Contract,
  Payment,
  BlockchainRecord,
  UserProfile,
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
  listProjects: (): Promise<ProjectDetail[]> => resolveAfter(projects),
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
