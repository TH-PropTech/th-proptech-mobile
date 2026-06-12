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

function resolveAfter<T>(value: T): Promise<T> {
  return Promise.resolve(value)
}

export const mobileRepository = {
  listProperties: (): Promise<PropertyDetail[]> => resolveAfter(properties),
  getProperty: (id: string): Promise<PropertyDetail | undefined> =>
    resolveAfter(getPropertyById(id)),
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
