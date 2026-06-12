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
  listProperties: () => resolveAfter(properties),
  getProperty: (id: string) => resolveAfter(getPropertyById(id)),
  listProjects: () => resolveAfter(projects),
  getProject: (id: string) => resolveAfter(getProjectById(id)),
  getJourney: () =>
    resolveAfter({
      steps: journeySteps,
      bookings,
      contracts,
      payments,
      blockchainRecords,
    }),
  getLandlordJourney: () =>
    resolveAfter({
      steps: landlordJourneySteps,
      bookings: landlordBookings,
      contracts: landlordContracts,
      payments: landlordPayments,
      blockchainRecords: landlordBlockchainRecords,
    }),
  getProfile: () => resolveAfter(profile),
}

