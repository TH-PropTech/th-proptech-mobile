import { getProjectById, projects } from './projects'
import { getPropertyById, properties } from './properties'
import {
  blockchainRecords,
  bookings,
  contracts,
  journeySteps,
  payments,
  profile,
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
  getProfile: () => resolveAfter(profile),
}
