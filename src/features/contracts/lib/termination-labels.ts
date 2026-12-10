import type {
  TerminationGround,
  TerminationMode,
  TerminationResponseKind,
  TerminationRole,
  TerminationStatus,
} from '../api/termination-api'
import { humanizeCode } from './contract-labels'

const STATUS_LABELS: Record<TerminationStatus, string> = {
  'pending-counterparty': 'Chờ phản hồi',
  accepted: 'Đã đồng ý, chờ tới ngày chấm dứt',
  rejected: 'Bị từ chối',
  cancelled: 'Đã hủy',
  delivered: 'Đã gửi thông báo, chờ tới ngày chấm dứt',
  effective: 'Đã chấm dứt',
}

const MODE_LABELS: Record<TerminationMode, string> = {
  agreement: 'Thỏa thuận chấm dứt',
  unilateral: 'Thông báo đơn phương chấm dứt',
}

const RESPONSE_LABELS: Record<TerminationResponseKind, string> = {
  accepted: 'Đã đồng ý',
  rejected: 'Đã từ chối',
  acknowledged: 'Đã nhận thông báo',
  objection: 'Đã phản đối',
}

const ROLE_LABELS: Record<TerminationRole, string> = {
  tenant: 'Khách thuê',
  landlord: 'Chủ nhà',
}

export const TERMINATION_NO_GROUND_CODE = 'NO_STATED_GROUND'
export const TERMINATION_MIN_NOTICE_DAYS = 30
export const TERMINATION_NOTE_MAX = 2000

/** `initiatorRole` cho phép gọi đích danh bên đang chờ phản hồi thay vì nói chung chung. */
export const getTerminationStatusLabel = (
  status: string,
  initiatorRole?: TerminationRole
): string => {
  if (status === 'pending-counterparty' && initiatorRole) {
    const waitingRole = initiatorRole === 'tenant' ? 'landlord' : 'tenant'
    return `Chờ ${ROLE_LABELS[waitingRole].toLowerCase()} phản hồi`
  }
  return STATUS_LABELS[status as TerminationStatus] ?? humanizeCode(status)
}

export const getTerminationModeLabel = (mode: string): string =>
  MODE_LABELS[mode as TerminationMode] ?? humanizeCode(mode)

export const getTerminationResponseLabel = (kind: string): string =>
  RESPONSE_LABELS[kind as TerminationResponseKind] ?? humanizeCode(kind)

export const getTerminationRoleLabel = (role: string): string =>
  ROLE_LABELS[role as TerminationRole] ?? humanizeCode(role)

const pad = (n: number): string => String(n).padStart(2, '0')

/** Ngày YYYY-MM-DD theo giờ máy người dùng (hợp đồng tính theo ngày, không theo giờ). */
export function toDateInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Ngày hiệu lực sớm nhất của thông báo đơn phương: hôm nay + max(báo trước, 30) ngày. */
export function earliestUnilateralDate(
  now: Date,
  noticeDays: number = TERMINATION_MIN_NOTICE_DAYS
): string {
  const days = Math.max(noticeDays, TERMINATION_MIN_NOTICE_DAYS)
  return toDateInputValue(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
  )
}

/** Số ngày còn lại tới ngày hiệu lực (>= 0), tính theo ngày lịch. */
export function daysUntil(isoDate: string, now: Date): number {
  const target = new Date(isoDate)
  const a = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate())
  const b = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.max(0, Math.round((a - b) / 86_400_000))
}

export function formatTerminationDate(iso: string): string {
  const d = new Date(iso)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}

export function resolveGroundDisplay(
  groundCode: string,
  grounds?: TerminationGround[]
): { citation: string; description: string } {
  if (groundCode === TERMINATION_NO_GROUND_CODE) {
    return {
      citation: 'Bộ luật Dân sự 2015 Điều 328, Điều 428',
      description:
        'Không nêu căn cứ luật định (tự nguyện đơn phương chấm dứt hợp đồng)',
    }
  }
  if (groundCode === 'MUTUAL') {
    return {
      citation: 'Luật Nhà ở 2023 Điều 171 khoản 2 điểm b',
      description: 'Hai bên thỏa thuận chấm dứt hợp đồng',
    }
  }
  const found = grounds?.find(g => g.code === groundCode)
  if (found) {
    return {
      citation: found.citation,
      description: found.description,
    }
  }
  return {
    citation: 'Căn cứ theo hợp đồng thuê',
    description: humanizeCode(groundCode),
  }
}
