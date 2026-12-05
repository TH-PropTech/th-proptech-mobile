import type { MaintenanceRequestStatus } from '../api/maintenance-api'

export const MAINTENANCE_DESCRIPTION_MIN = 10
export const MAINTENANCE_DESCRIPTION_MAX = 1000

export const MAINTENANCE_STATUS_LABELS: Record<
  MaintenanceRequestStatus,
  string
> = {
  pending: 'Chờ xử lý',
  resolved: 'Đã xử lý',
}

/** Form gửi chỉ hiện cho khách thuê khi hợp đồng đang hiệu lực. */
export function canSubmitMaintenance(
  role: 'tenant' | 'landlord' | null,
  contractStatus: string | undefined
): boolean {
  return role === 'tenant' && contractStatus === 'active'
}

export function isMaintenanceDescriptionValid(text: string): boolean {
  const length = text.trim().length
  return (
    length >= MAINTENANCE_DESCRIPTION_MIN &&
    length <= MAINTENANCE_DESCRIPTION_MAX
  )
}
