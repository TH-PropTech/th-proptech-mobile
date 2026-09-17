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
  acceptedTermsVersion?: number
  acceptedTermsHash?: string
  flowProfileVersion?: number
  flowProfileHash?: string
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
  packages: {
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
  }[]
  disclosure: {
    version: string
    hash: string
    items: { id: string; title: string; body: string; required: boolean }[]
  }
  terms?: {
    key: string
    version: number
    hash: string
    url: string
  } | null
  flowProfile?: {
    profileId: string
    name: string
    version: number
    hash: string
    precedence: string
    steps: unknown
  } | null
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

export function isRentalTermsStaleError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const err = error as {
    code?: string
    message?: string
    status?: number
    response?: { status?: number; data?: { code?: string; message?: string } }
  }
  return (
    err.code === 'TERMS_STALE' ||
    err.status === 409 ||
    err.response?.status === 409 ||
    err.response?.data?.code === 'TERMS_STALE' ||
    Boolean(err.message?.includes('TERMS_STALE')) ||
    Boolean(err.response?.data?.message?.includes('TERMS_STALE'))
  )
}
