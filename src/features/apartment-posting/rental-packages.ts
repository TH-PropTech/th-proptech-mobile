/**
 * Gói thuê do chủ nhà cấu hình khi đăng tin. Phản chiếu form web
 * (frontend/src/features/apartment-posting): cùng giá trị mặc định, cùng giới hạn, cùng payload.
 * Mọi hàm là thuần: nhận mảng gói, trả mảng mới.
 */
import type { UtilityRates } from './utility-rates'
import { utilityRatesProblem } from './utility-rates'
import { fixedDepositError, MAX_DEPOSIT_MONTHS, rentError } from './rent-limits'

export type PackageDuration = 3 | 6 | 12 | 24
export type PaymentCycle = 1 | 3 | 6
export type PrepaidMode = 'DEFAULT' | 'NONE' | 'MONTHS' | 'FULL'

export type DepositPolicy =
  | { type: 'MONTHS_OF_RENT'; months: number }
  | { type: 'FIXED_AMOUNT'; amount: number }

export type PrepaidRent =
  | { type: 'NONE' }
  | { type: 'MONTHS'; months: number }
  | { type: 'FULL' }

export interface SettlementPolicy {
  holdingDeposit?:
    | { type: 'FIXED_AMOUNT'; amount: number }
    | { type: 'PERCENT_OF_SECURITY'; percent: number }
  allowedPaymentCycles: PaymentCycle[]
  defaultPaymentCycle: PaymentCycle
  firstPaymentDueOffsetDays: number
}

export interface RentalPackageDraft {
  packageId: string
  version: number
  durationMonths: PackageDuration
  monthlyRent: number
  depositPolicy: DepositPolicy
  settlementPolicy?: SettlementPolicy | undefined
  moveOutPolicy?: { responseDays: number } | undefined
  prepaidRent?: PrepaidRent | undefined
  paymentDay?: number | undefined
  latePenaltyRate?: number | undefined
  terminationNoticeDays?: number | undefined
  customClauses?: string | undefined
  utilityRates?: UtilityRates | undefined
  status: 'active' | 'inactive'
}

export const PACKAGE_DURATIONS: {
  duration: PackageDuration
  label: string
  badge?: string
}[] = [
  { duration: 12, label: '12 tháng (Hợp đồng năm)', badge: 'Phổ biến nhất' },
  { duration: 6, label: '6 tháng (Nửa năm)', badge: 'Linh hoạt' },
  { duration: 3, label: '3 tháng (Ngắn hạn)', badge: 'Khách công tác' },
  { duration: 24, label: '24 tháng (Dài hạn 2 năm)' },
]

export const PAYMENT_CYCLES: PaymentCycle[] = [1, 3, 6]
export const MOVE_OUT_MIN_DAYS = 1
export const MOVE_OUT_MAX_DAYS = 15
export const MOVE_OUT_DEFAULT_DAYS = 3
export const CUSTOM_CLAUSES_MAX_LENGTH = 2000
export const DEFAULT_RENT_VND = 10_000_000

export const LEASE_TERM_DEFAULTS = {
  paymentDay: 1,
  latePenaltyRate: 0,
  terminationNoticeDays: 30,
} as const

export function findPackage(
  packages: RentalPackageDraft[],
  duration: PackageDuration
): RentalPackageDraft | undefined {
  return packages.find(
    p => p.durationMonths === duration && p.status === 'active'
  )
}

export function patchPackage(
  packages: RentalPackageDraft[],
  duration: PackageDuration,
  patch: Partial<RentalPackageDraft>
): RentalPackageDraft[] {
  return packages.map(p =>
    p.durationMonths === duration ? { ...p, ...patch } : p
  )
}

function newPackage(
  duration: PackageDuration,
  baseRentVnd: number
): RentalPackageDraft {
  return {
    packageId: `pkg-${duration}m`,
    version: 1,
    durationMonths: duration,
    monthlyRent: baseRentVnd > 0 ? Math.round(baseRentVnd) : DEFAULT_RENT_VND,
    depositPolicy: { type: 'MONTHS_OF_RENT', months: 1 },
    status: 'active',
  }
}

/** Bật gói: kích hoạt lại gói cũ hoặc tạo gói mới theo giá thuê của tin. Tắt gói: bỏ gói khỏi danh sách. */
export function togglePackage(
  packages: RentalPackageDraft[],
  duration: PackageDuration,
  checked: boolean,
  baseRentVnd: number
): RentalPackageDraft[] {
  if (!checked) return packages.filter(p => p.durationMonths !== duration)
  if (packages.some(p => p.durationMonths === duration)) {
    return patchPackage(packages, duration, { status: 'active' })
  }
  return [...packages, newPackage(duration, baseRentVnd)]
}

export function setDepositType(
  packages: RentalPackageDraft[],
  duration: PackageDuration,
  type: DepositPolicy['type']
): RentalPackageDraft[] {
  const pkg = packages.find(p => p.durationMonths === duration)
  if (!pkg) return packages
  return patchPackage(packages, duration, {
    depositPolicy:
      type === 'MONTHS_OF_RENT'
        ? { type, months: 1 }
        : { type, amount: Math.max(1, Math.round(pkg.monthlyRent)) },
  })
}

/** `value` là số tháng (cọc theo tháng tiền nhà) hoặc số tiền VND (cọc cố định). */
export function setDepositValue(
  packages: RentalPackageDraft[],
  duration: PackageDuration,
  value: number
): RentalPackageDraft[] {
  const pkg = packages.find(p => p.durationMonths === duration)
  if (!pkg) return packages
  return patchPackage(packages, duration, {
    depositPolicy:
      pkg.depositPolicy.type === 'MONTHS_OF_RENT'
        ? { type: 'MONTHS_OF_RENT', months: Math.max(1, Math.round(value)) }
        : { type: 'FIXED_AMOUNT', amount: Math.max(1, Math.round(value)) },
  })
}

export function maxPrepaidMonths(duration: number): number {
  return Math.max(1, duration - 1)
}

export function choosePrepaidRent(
  packages: RentalPackageDraft[],
  duration: PackageDuration,
  mode: PrepaidMode
): RentalPackageDraft[] {
  const prepaidRent: PrepaidRent | undefined =
    mode === 'DEFAULT'
      ? undefined
      : mode === 'MONTHS'
        ? { type: 'MONTHS', months: Math.min(2, maxPrepaidMonths(duration)) }
        : { type: mode }
  return patchPackage(packages, duration, { prepaidRent })
}

export function setPrepaidMonths(
  packages: RentalPackageDraft[],
  duration: PackageDuration,
  months: number
): RentalPackageDraft[] {
  return patchPackage(packages, duration, {
    prepaidRent: {
      type: 'MONTHS',
      months: Math.min(
        maxPrepaidMonths(duration),
        Math.max(1, Math.round(months) || 1)
      ),
    },
  })
}

export function resolvePrepaidMonths(
  policy: PrepaidRent | undefined,
  durationMonths: number
): number | null {
  if (!policy) return null
  if (policy.type === 'NONE') return 0
  if (policy.type === 'FULL') return durationMonths
  return Math.min(Math.max(1, Math.round(policy.months)), durationMonths)
}

export function toggleSettlementPolicy(
  packages: RentalPackageDraft[],
  duration: PackageDuration,
  enabled: boolean
): RentalPackageDraft[] {
  return patchPackage(packages, duration, {
    settlementPolicy: enabled
      ? {
          holdingDeposit: { type: 'PERCENT_OF_SECURITY', percent: 30 },
          allowedPaymentCycles: [...PAYMENT_CYCLES],
          defaultPaymentCycle: 1,
          firstPaymentDueOffsetDays: 3,
        }
      : undefined,
  })
}

export function updateSettlementPolicy(
  packages: RentalPackageDraft[],
  duration: PackageDuration,
  update: (policy: SettlementPolicy) => SettlementPolicy
): RentalPackageDraft[] {
  return packages.map(p =>
    p.durationMonths !== duration || !p.settlementPolicy
      ? p
      : { ...p, settlementPolicy: update(p.settlementPolicy) }
  )
}

/** Bật/tắt một chu kỳ cho phép; luôn còn ít nhất 1 chu kỳ và chu kỳ mặc định luôn nằm trong danh sách. */
export function toggleAllowedCycle(
  policy: SettlementPolicy,
  cycle: PaymentCycle,
  on: boolean
): SettlementPolicy {
  const cycles = on
    ? [...new Set([...policy.allowedPaymentCycles, cycle])].sort(
        (a, b) => a - b
      )
    : policy.allowedPaymentCycles.filter(item => item !== cycle)
  const allowed: PaymentCycle[] = cycles.length ? cycles : [1]
  return {
    ...policy,
    allowedPaymentCycles: allowed,
    defaultPaymentCycle: allowed.includes(policy.defaultPaymentCycle)
      ? policy.defaultPaymentCycle
      : (allowed[0] ?? 1),
  }
}

export function clampMoveOutDays(raw: number): number {
  return Math.min(
    MOVE_OUT_MAX_DAYS,
    Math.max(MOVE_OUT_MIN_DAYS, Math.round(raw) || MOVE_OUT_MIN_DAYS)
  )
}

export interface PackageProblems {
  rent: string | null
  deposit: string | null
}

/** Lỗi chặn cứng của một gói đang bật; khớp schema của form web. */
export function getPackageProblems(pkg: RentalPackageDraft): PackageProblems {
  const rent =
    pkg.monthlyRent > 0
      ? rentError(pkg.monthlyRent)
      : 'Giá thuê gói phải lớn hơn 0'
  let deposit: string | null = null
  if (pkg.depositPolicy.type === 'MONTHS_OF_RENT') {
    const { months } = pkg.depositPolicy
    if (months < 1 || months > MAX_DEPOSIT_MONTHS) {
      deposit = `Tiền cọc từ 1 đến ${MAX_DEPOSIT_MONTHS} tháng`
    }
  } else if (pkg.depositPolicy.amount <= 0) {
    deposit = 'Số tiền cọc cố định phải lớn hơn 0'
  } else {
    deposit = fixedDepositError(pkg.depositPolicy.amount, pkg.monthlyRent)
  }
  return { rent, deposit }
}

export function leaseTermsProblem(pkg: RentalPackageDraft): string | null {
  const { paymentDay, latePenaltyRate, terminationNoticeDays, customClauses } =
    pkg
  if (
    paymentDay !== undefined &&
    (!Number.isInteger(paymentDay) || paymentDay < 1 || paymentDay > 31)
  ) {
    return 'Ngày thanh toán từ 1 đến 31'
  }
  if (
    latePenaltyRate !== undefined &&
    (latePenaltyRate < 0 || latePenaltyRate > 20)
  ) {
    return 'Lãi phạt từ 0 đến 20%/năm'
  }
  if (
    terminationNoticeDays !== undefined &&
    (!Number.isInteger(terminationNoticeDays) ||
      terminationNoticeDays < 30 ||
      terminationNoticeDays > 365)
  ) {
    return 'Báo trước từ 30 đến 365 ngày'
  }
  if (customClauses && customClauses.length > CUSTOM_CLAUSES_MAX_LENGTH) {
    return `Điều khoản riêng tối đa ${CUSTOM_CLAUSES_MAX_LENGTH} ký tự`
  }
  return utilityRatesProblem(pkg.utilityRates)
}

/** Thông điệp lỗi đầu tiên của các gói đang bật, hoặc null nếu hợp lệ. */
export function firstPackageError(
  packages: RentalPackageDraft[]
): string | null {
  for (const pkg of packages) {
    if (pkg.status !== 'active') continue
    const { rent, deposit } = getPackageProblems(pkg)
    const problem = rent ?? deposit ?? leaseTermsProblem(pkg)
    if (problem) return `Gói ${pkg.durationMonths} tháng: ${problem}`
  }
  return null
}

/** Không chọn gói nào thì tạo gói chuẩn 12 tháng từ giá thuê của tin, cọc 1 tháng (như web). */
export function ensureRentalPackagesFallback(
  baseRentVnd: number,
  existing: RentalPackageDraft[] = []
): RentalPackageDraft[] {
  if (existing.some(p => p.status === 'active')) return existing
  return [
    {
      packageId: 'pkg-default-12m',
      version: 1,
      durationMonths: 12,
      monthlyRent: baseRentVnd > 0 ? Math.round(baseRentVnd) : DEFAULT_RENT_VND,
      depositPolicy: { type: 'MONTHS_OF_RENT', months: 1 },
      status: 'active',
    },
  ]
}

const READ_ONLY_PACKAGE_FIELDS = [
  'resolvedDepositAmount',
  'resolvedHoldingDepositAmount',
  'resolvedSecurityTopUpAmount',
  'resolvedPrepaidRentMonths',
  'resolvedPrepaidRentAmount',
] as const

/** Bỏ các trường backend tự tính (có khi sửa tin) để không bị từ chối khi gửi lại. */
export function toApiPackages(
  packages: RentalPackageDraft[]
): Record<string, unknown>[] {
  return packages.map(pkg => {
    const clean: Record<string, unknown> = { ...pkg }
    for (const field of READ_ONLY_PACKAGE_FIELDS) delete clean[field]
    return clean
  })
}
