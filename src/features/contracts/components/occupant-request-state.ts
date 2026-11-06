import type { OccupantRequestStatus } from '../api/occupant-requests-api'

const STATUS_LABELS: Record<OccupantRequestStatus, string> = {
  'pending-landlord': 'Chờ chủ nhà quyết định',
  'pending-tenant': 'Chủ nhà đề xuất lại phụ phí, chờ bạn trả lời',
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

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
export const MAX_SURCHARGE = 10_000_000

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
  if (
    !ISO_DATE.test(values.moveInDate) ||
    Number.isNaN(Date.parse(values.moveInDate))
  )
    errors.moveInDate = 'Vui lòng nhập ngày chuyển vào (YYYY-MM-DD).'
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
