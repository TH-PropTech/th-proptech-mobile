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
  selectedExecutionPolicy?: MobileRentalExecutionPolicyRef
}

export type SelectableRentalPackageDuration = 3 | 6 | 12 | 24

export type MobileRentalExecutionStrategy = 'DEPOSIT_FIRST' | 'SIGN_FIRST'

export interface MobileRentalExecutionPolicyRef {
  policyId: string
  version: number
  strategy: MobileRentalExecutionStrategy
  contentHash: string
}

export const SELECTABLE_RENTAL_DURATIONS = [3, 6, 12, 24] as const

export interface MobileRentalPackage {
  packageId: string
  version: number
  durationMonths: number
  monthlyRent: number
  depositPolicy:
    | { type: 'MONTHS_OF_RENT'; months: number }
    | { type: 'FIXED_AMOUNT'; amount: number }
  resolvedDepositAmount: number
  status: 'active' | 'inactive'
  currency: 'VND'
  allowedExecutionPolicies?: MobileRentalExecutionPolicyRef[]
  defaultExecutionPolicy?: MobileRentalExecutionPolicyRef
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
  packages: MobileRentalPackage[]
  disclosure: {
    version: string
    hash: string
    items: { id: string; title: string; body: string; required: boolean }[]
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
    durationMonths: number
    monthlyRent: number
    resolvedDepositAmount: number
    defaultExecutionPolicy?: MobileRentalExecutionPolicyRef
  } | null
  executionPolicySnapshot?: MobileRentalExecutionPolicyRef | null
  contractId?: string | null
}

interface MobileRentalApplicationList {
  items: MobileRentalApplication[]
}

export function isSelectableRentalDuration(
  durationMonths: number
): durationMonths is SelectableRentalPackageDuration {
  return SELECTABLE_RENTAL_DURATIONS.some(
    duration => duration === durationMonths
  )
}

export function getSelectableRentalPackages(
  packages: readonly MobileRentalPackage[]
): MobileRentalPackage[] {
  return packages.filter(
    item =>
      item.status === 'active' &&
      isSelectableRentalDuration(item.durationMonths)
  )
}

export function getLegacyRentalPackages(
  packages: readonly MobileRentalPackage[]
): MobileRentalPackage[] {
  return packages.filter(item => item.durationMonths === 1)
}

export function getRentalExecutionPolicies(
  packageItem: MobileRentalPackage | undefined
): MobileRentalExecutionPolicyRef[] {
  if (!packageItem) return []
  if (packageItem.allowedExecutionPolicies?.length) {
    return packageItem.allowedExecutionPolicies
  }
  return packageItem.defaultExecutionPolicy
    ? [packageItem.defaultExecutionPolicy]
    : []
}

export function getDefaultRentalExecutionPolicy(
  packageItem: MobileRentalPackage | undefined
): MobileRentalExecutionPolicyRef | null {
  const policies = getRentalExecutionPolicies(packageItem)
  return policies.length === 1 ? (policies[0] ?? null) : null
}

export function isCurrentRentalExecutionPolicySelection(
  packageItem: MobileRentalPackage | undefined,
  selectedPolicy: MobileRentalExecutionPolicyRef | null
): boolean {
  const policies = getRentalExecutionPolicies(packageItem)
  if (policies.length === 0) return selectedPolicy === null
  return Boolean(
    selectedPolicy &&
    policies.some(
      policy =>
        policy.policyId === selectedPolicy.policyId &&
        policy.version === selectedPolicy.version &&
        policy.strategy === selectedPolicy.strategy &&
        policy.contentHash === selectedPolicy.contentHash
    )
  )
}

export function getRentalExecutionStrategyLabel(
  strategy: MobileRentalExecutionStrategy
): string {
  return strategy === 'DEPOSIT_FIRST'
    ? 'Cọc trước, ký sau'
    : 'Ký trước, cọc sau'
}

export function isCurrentRentalPackageSelection(
  context: MobileRentalApplicationContext,
  packageId: string,
  packageVersion: number
): boolean {
  return Boolean(
    context.enabled &&
    context.eligible &&
    getSelectableRentalPackages(context.packages).some(
      item => item.packageId === packageId && item.version === packageVersion
    )
  )
}

export function getRentalPackageDurationLabel(durationMonths: number): string {
  return durationMonths === 1
    ? '1 tháng · gói legacy (chỉ đọc)'
    : `${durationMonths} tháng`
}

export function getMobileRentalApplicationContextMessage(
  context: Pick<MobileRentalApplicationContext, 'enabled' | 'eligible'>,
  selectablePackageCount: number,
  legacyPackageCount: number
): string {
  if (!context.enabled) return 'Luồng đặt thuê đang tạm bảo trì.'
  if (!context.eligible) return 'Căn hộ chưa đủ điều kiện nhận yêu cầu thuê.'
  if (selectablePackageCount === 0 && legacyPackageCount > 0) {
    return 'Căn hộ chỉ còn gói 1 tháng legacy để xem; không thể tạo đơn thuê mới.'
  }
  return 'Căn hộ hiện chưa có gói thuê mới đang hoạt động.'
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

/** Tên căn hộ để hiển thị; lỗi mạng/không có tên trả null để UI hiện "Chưa cập nhật". */
export async function getApartmentTitleMobile(
  apartmentId: string
): Promise<string | null> {
  try {
    const apartment = await apiClient.get<{ title?: string }>(
      `/apartments/${encodeURIComponent(apartmentId)}`
    )
    return apartment.title?.trim() || null
  } catch (cause: unknown) {
    if (__DEV__) {
      globalThis.console.warn('Không tải được tên căn hộ', apartmentId, cause)
    }
    return null
  }
}
