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
  acceptedTermsVersion?: number
  acceptedTermsHash?: string
  occupantsDetail?: MobileOccupantDetail[]
  vehicles?: MobileRentalVehicle[]
  emergencyContact?: MobileEmergencyContact
  viewingBookingId?: string
  feeScheduleId?: string
  feeScheduleVersion?: number
  feeContentHash?: string
  feeAcknowledgedHash?: string
}

export interface MobileFeeQuoteLine {
  feeKind: string
  payerRole: 'tenant' | 'landlord'
  amountBeforeVat: number
  vatAmount: number
  amount: number
}

/** Biểu phí nền tảng báo giá cho gói thuê; phải gửi lại đúng mã băm khi nộp hồ sơ. */
export interface MobileFeeSnapshot {
  scheduleId: string
  version: number
  contentHash: string
  quote: MobileFeeQuoteLine[]
}

export interface MobileOccupantDetail {
  fullName: string
  birthYear: number
  relationship: string
}

export type MobileVehicleType = 'motorbike' | 'car' | 'bicycle'

export interface MobileRentalVehicle {
  type: MobileVehicleType
  quantity: number
}

export interface MobileEmergencyContact {
  fullName: string
  relationship: string
  phone: string
}

/** Cấu hình bước 1 do chủ nhà đặt trong luồng thuê; cùng hình dạng với web. */
export interface MobileRentalStep1Config {
  moveInDateLabel: string
  minMoveInLeadDays: number
  maxMoveInLeadDays: number
  minOccupants: number
  maxOccupants: number
  allowNotes: boolean
  notesMaxLength: number
}

export interface MobileRentalTermsRef {
  key: string
  version: number
  hash: string
  url: string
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
  feeSnapshot?: MobileFeeSnapshot | null
}

/** Phí dịch vụ khách thuê phải trả (đã gồm VAT); `null` khi gói không thu phí khách. */
export function getTenantServiceFee(
  packageItem: Pick<MobileRentalPackage, 'feeSnapshot'> | undefined
): number | null {
  const line = packageItem?.feeSnapshot?.quote.find(
    item => item.payerRole === 'tenant'
  )
  return line && line.amount > 0 ? line.amount : null
}

/** Trường phí gửi kèm hồ sơ; backend từ chối nếu thiếu hoặc lệch bản báo giá. */
export function getFeeFields(
  packageItem: Pick<MobileRentalPackage, 'feeSnapshot'> | undefined,
  acknowledged: boolean
): Pick<
  MobileRentalApplicationInput,
  | 'feeScheduleId'
  | 'feeScheduleVersion'
  | 'feeContentHash'
  | 'feeAcknowledgedHash'
> {
  const snapshot = packageItem?.feeSnapshot
  if (!snapshot) return {}
  return {
    feeScheduleId: snapshot.scheduleId,
    feeScheduleVersion: snapshot.version,
    feeContentHash: snapshot.contentHash,
    ...(acknowledged ? { feeAcknowledgedHash: snapshot.contentHash } : {}),
  }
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
  /** Giới hạn số người ở của căn hộ; null khi tin cũ chưa đặt. */
  maxOccupants?: number | null
  flowProfile?: {
    steps?: { step1?: Partial<MobileRentalStep1Config> }
  } | null
  packages: MobileRentalPackage[]
  disclosure: {
    version: string
    hash: string
    items: { id: string; title: string; body: string; required: boolean }[]
  }
  terms?: MobileRentalTermsRef | null
}

export function getAcceptedTermsFields(
  context: Pick<MobileRentalApplicationContext, 'terms'>
): Pick<
  MobileRentalApplicationInput,
  'acceptedTermsVersion' | 'acceptedTermsHash'
> {
  return context.terms
    ? {
        acceptedTermsVersion: context.terms.version,
        acceptedTermsHash: context.terms.hash,
      }
    : {}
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
  contractHandoff?: {
    state: 'pending' | 'provisioning' | 'ready' | 'failed' | 'rejected'
    contractId?: string | null
    href?: string | null
    reasonCode?: string | null
    contractStatus?: string | null
    signedByTenant?: boolean | null
  } | null
  apartmentTitle?: string | null
  tenantId?: string | null
  landlordId?: string | null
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
  if (!context.enabled) return 'Luồng đăng ký thuê đang tạm bảo trì.'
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

const APARTMENT_TITLE_LOADING = 'Đang tải tên căn hộ…'
const apartmentTitleCache = new Map<string, string>()
const apartmentTitleInflight = new Map<string, Promise<string | null>>()

/** Tên căn hộ để hiển thị; lỗi mạng/không có tên trả null để UI hiện "Chưa cập nhật". Tên đã tải được nhớ, request trùng được gộp. */
export function getApartmentTitleMobile(
  apartmentId: string
): Promise<string | null> {
  const cached = apartmentTitleCache.get(apartmentId)
  if (cached) return Promise.resolve(cached)
  const pending = apartmentTitleInflight.get(apartmentId)
  if (pending) return pending

  const request = apiClient
    .get<{ title?: string }>(`/apartments/${encodeURIComponent(apartmentId)}`)
    .then(apartment => {
      const title = apartment.title?.trim() || null
      if (title) apartmentTitleCache.set(apartmentId, title)
      return title
    })
    .catch((cause: unknown) => {
      if (__DEV__) {
        globalThis.console.warn('Không tải được tên căn hộ', apartmentId, cause)
      }
      return null
    })
    .finally(() => apartmentTitleInflight.delete(apartmentId))
  apartmentTitleInflight.set(apartmentId, request)
  return request
}

/**
 * Báo ngay map tên (tên đã nhớ, còn lại là chữ "đang tải"), rồi báo lại mỗi khi
 * một tên về. Danh sách đơn không phải chờ từng request căn hộ.
 */
export async function resolveApartmentTitles(
  apartmentIds: readonly string[],
  onTitles: (titles: Record<string, string | null>) => void
): Promise<void> {
  const titles: Record<string, string | null> = {}
  const missing: string[] = []
  for (const id of apartmentIds) {
    const cached = apartmentTitleCache.get(id)
    if (cached) {
      titles[id] = cached
    } else {
      titles[id] = APARTMENT_TITLE_LOADING
      missing.push(id)
    }
  }
  onTitles({ ...titles })
  await Promise.all(
    missing.map(async id => {
      titles[id] = await getApartmentTitleMobile(id)
      onTitles({ ...titles })
    })
  )
}
