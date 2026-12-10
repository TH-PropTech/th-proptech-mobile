import type { OccupantRequestStatus } from '../api/occupant-requests-api'

const STATUS_LABELS: Record<OccupantRequestStatus, string> = {
  'pending-landlord': 'Chờ chủ nhà quyết định',
  'pending-tenant': 'Chờ bạn phản hồi phụ phí',
  agreed: 'Hai bên đã thống nhất, phụ lục đã tạo',
  rejected: 'Bị từ chối',
}

export const getOccupantStatusLabel = (status: OccupantRequestStatus): string =>
  STATUS_LABELS[status]

export interface OccupantFormValues {
  fullName: string
  birthYear: string
  relationship: string
  moveInDate: string
  reason: string
  surcharge: string
  idPhotoCount: number
}

export type OccupantFormErrors = Partial<
  Record<
    | 'fullName'
    | 'birthYear'
    | 'relationship'
    | 'moveInDate'
    | 'reason'
    | 'surcharge'
    | 'idPhotos'
    | 'limit',
    string
  >
>

const DISPLAY_DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/
export const MAX_SURCHARGE = 10_000_000

/** Đổi dd/mm/yyyy (người dùng nhập) sang yyyy-mm-dd (API); null nếu ngày không có thật. */
export function parseDisplayDate(value: string): string | null {
  const match = DISPLAY_DATE.exec(value.trim())
  if (!match) return null
  const [, day, month, year] = match
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
  const isReal =
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day)
  return isReal ? `${year}-${month}-${day}` : null
}

/** Còn chỗ khi số người hiện tại + 1 chưa vượt giới hạn; giới hạn null nghĩa là căn hộ chưa đặt. */
export function hasOccupantRoom(
  current: number,
  max: number | null,
  adding = 1
): boolean {
  return max === null || current + adding <= max
}

export function validateOccupantForm(
  values: OccupantFormValues,
  current: number,
  max: number | null,
  now = new Date()
): OccupantFormErrors {
  const errors: OccupantFormErrors = {}
  const year = Number(values.birthYear)
  const surcharge = Number(
    values.surcharge.trim() === '' ? 0 : values.surcharge
  )
  if (!hasOccupantRoom(current, max))
    errors.limit = `Căn hộ này cho phép tối đa ${max} người ở.`
  if (!values.fullName.trim()) errors.fullName = 'Vui lòng nhập họ tên người ở.'
  if (
    !/^\d{4}$/.test(values.birthYear) ||
    year < 1900 ||
    year > now.getFullYear()
  )
    errors.birthYear = 'Vui lòng nhập năm sinh hợp lệ.'
  if (!values.relationship.trim())
    errors.relationship = 'Vui lòng nhập quan hệ với người thuê.'
  if (parseDisplayDate(values.moveInDate) === null)
    errors.moveInDate = 'Vui lòng nhập ngày dọn vào theo dạng dd/mm/yyyy.'
  if (!values.reason.trim()) errors.reason = 'Vui lòng nhập lý do.'
  if (
    !Number.isInteger(surcharge) ||
    surcharge < 0 ||
    surcharge > MAX_SURCHARGE
  )
    errors.surcharge = 'Phụ phí phải là số nguyên (đồng), từ 0 đến 10.000.000.'
  if (values.idPhotoCount < 1)
    errors.idPhotos = 'Vui lòng tải ảnh giấy tờ của người ở.'
  return errors
}

/** Tóm tắt trước khi gửi: số người sau khi thêm và tiền thuê mới. */
export function summarizeOccupantRequest(
  current: number,
  currentRent: number,
  surcharge: number
): { totalAfter: number; newRent: number } {
  return { totalAfter: current + 1, newRent: currentRent + surcharge }
}
