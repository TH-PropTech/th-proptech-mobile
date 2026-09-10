import { apiClient } from '@/shared/api/api-client'

export interface MobileRentalApplicationInput {
  apartmentId: string
  packageId?: string
  packageVersion?: number
  occupants: number
  moveInDate: string
  leaseDurationMonths: number
  occupation: string
  hasPets: boolean
  notes?: string
}

export interface MobileRentalApplication extends MobileRentalApplicationInput {
  _id: string
  status: 'pending' | 'accepted' | 'rejected'
  reasonCode: string | null
  actorTimestamp: string | null
  createdAt: string
}

interface MobileRentalApplicationList {
  items: MobileRentalApplication[]
}

export async function createRentalApplicationMobile(
  input: MobileRentalApplicationInput
): Promise<MobileRentalApplication> {
  return apiClient.post<MobileRentalApplication>('/rental-applications', input)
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
