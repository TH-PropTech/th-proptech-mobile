import { apiClient } from '@/shared/api/api-client'

export interface MobileRentalApplicationInput {
  apartmentId: string
  packageId: string
  packageVersion: number
  occupants: number
  moveInDate: string
  occupation: string
  hasPets: boolean
  notes?: string
  disclosureVersion: string
  acknowledgedDisclosureIds: string[]
}

export interface MobileRentalApplicationContext {
  enabled: boolean
  eligible: boolean
  reasonCode: string | null
  listing: {
    id: string
    title: string
    address: string
    area: number
    status: string
    landlordDisplayName: string | null
  }
  pricingRevision: number
  packages: Array<{
    packageId: string
    version: number
    durationMonths: 1 | 3 | 6 | 12 | 24
    monthlyRent: number
    depositPolicy:
      | { type: 'MONTHS_OF_RENT'; months: number }
      | { type: 'FIXED_AMOUNT'; amount: number }
    resolvedDepositAmount: number
    status: 'active' | 'inactive'
    currency: 'VND'
  }>
  disclosure: {
    version: string
    hash: string
    items: Array<{ id: string; title: string; body: string; required: boolean }>
  }
}

export interface MobileRentalApplication {
  apartmentId: string
  occupants: number
  moveInDate: string
  occupation: string
  hasPets: boolean
  notes?: string
  _id: string
  status: 'pending' | 'accepted' | 'rejected'
  reasonCode: string | null
  actorTimestamp: string | null
  createdAt: string
  packageSnapshot?: {
    packageId: string
    version: number
    durationMonths: 1 | 3 | 6 | 12 | 24
    monthlyRent: number
    resolvedDepositAmount: number
  } | null
  contractId?: string | null
}

interface MobileRentalApplicationList {
  items: MobileRentalApplication[]
}

export async function createRentalApplicationMobile(
  input: MobileRentalApplicationInput
): Promise<MobileRentalApplication> {
  return apiClient.post<MobileRentalApplication>('/rental-applications', input)
}

export async function getRentalApplicationContextMobile(
  apartmentId: string
): Promise<MobileRentalApplicationContext> {
  return apiClient.get<MobileRentalApplicationContext>(
    `/rental-applications/context/${apartmentId}`
  )
}

export async function getRentalApplicationsMobile(
  mode: 'tenant' | 'landlord'
): Promise<MobileRentalApplication[]> {
  const path =
    mode === 'tenant'
      ? '/rental-applications/mine?page=1&limit=20'
      : '/rental-applications/received?page=1&limit=20'
  const result = await apiClient.get<MobileRentalApplicationList>(path)
  return result.items
}

export async function respondRentalApplicationMobile(
  id: string,
  status: 'accepted' | 'rejected',
  reasonCode: string
): Promise<MobileRentalApplication> {
  return apiClient.patch<MobileRentalApplication>(
    `/rental-applications/${id}/respond`,
    { status, reasonCode }
  )
}
