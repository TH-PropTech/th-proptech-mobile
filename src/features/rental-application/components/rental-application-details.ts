import type {
  MobileEmergencyContact,
  MobileOccupantDetail,
  MobileRentalApplicationInput,
  MobileRentalStep1Config,
  MobileRentalVehicle,
  MobileVehicleType,
} from '../api/rental-application-api'
import {
  addDays,
  fromMoveInIsoDate,
  startOfDay,
} from './rental-application-move-in-date'

export interface RentalDetails {
  occupants: number
  moveInDate: string
  occupation: string
  hasPets: boolean
  notes: string
  occupantsDetail: MobileOccupantDetail[]
  emergencyContact: MobileEmergencyContact
  viewingBookingId: string
  vehicleCounts: Record<MobileVehicleType, number>
}

export const INITIAL_RENTAL_DETAILS: RentalDetails = {
  occupants: 1,
  moveInDate: '',
  occupation: '',
  hasPets: false,
  notes: '',
  occupantsDetail: [],
  emergencyContact: { fullName: '', relationship: '', phone: '' },
  viewingBookingId: '',
  vehicleCounts: { motorbike: 0, car: 0, bicycle: 0 },
}

export const VEHICLE_OPTIONS: readonly {
  type: MobileVehicleType
  label: string
}[] = [
  { type: 'motorbike', label: 'Xe máy' },
  { type: 'car', label: 'Ô tô' },
  { type: 'bicycle', label: 'Xe đạp' },
]

export const OCCUPATION_MAX_LENGTH = 200
const DEFAULT_MAX_OCCUPANTS = 20
const DEFAULT_NOTES_MAX_LENGTH = 1000
export const DEFAULT_MOVE_IN_LABEL = 'Ngày dự kiến chuyển vào'

export type RentalDetailsErrors = Partial<
  Record<
    | 'occupants'
    | 'moveInDate'
    | 'occupation'
    | 'notes'
    | 'occupantsDetail'
    | 'emergencyContact',
    string
  >
>

/** Giới hạn áp dụng: nhỏ hơn giữa giới hạn của căn hộ và của luồng thuê. */
export function resolveOccupantLimit(
  profileMax: number | undefined,
  apartmentMax: number | null | undefined
): { max: number; fromApartment: boolean } {
  const profile = profileMax ?? DEFAULT_MAX_OCCUPANTS
  if (
    apartmentMax !== null &&
    apartmentMax !== undefined &&
    apartmentMax < profile
  ) {
    return { max: apartmentMax, fromApartment: true }
  }
  return { max: profile, fromApartment: false }
}

export function getNotesMaxLength(
  config?: Partial<MobileRentalStep1Config>
): number {
  return config?.notesMaxLength ?? DEFAULT_NOTES_MAX_LENGTH
}

function validateMoveInDate(
  moveInDate: string,
  config: Partial<MobileRentalStep1Config> | undefined,
  today: Date
): string | undefined {
  const selected = fromMoveInIsoDate(moveInDate)
  if (!selected || selected < today) {
    return 'Ngày chuyển vào không được trước hôm nay.'
  }
  const minLead = config?.minMoveInLeadDays ?? 0
  if (minLead > 0 && selected < addDays(today, minLead)) {
    return `Ngày chuyển vào phải sau hôm nay ít nhất ${minLead} ngày.`
  }
  const maxLead = config?.maxMoveInLeadDays
  if (maxLead !== undefined && selected > addDays(today, maxLead)) {
    return `Ngày chuyển vào không được vượt quá ${maxLead} ngày tính từ hôm nay.`
  }
  return undefined
}

function validateOccupantsDetail(
  details: RentalDetails,
  today: Date
): string | undefined {
  if (details.occupantsDetail.length === 0) return undefined
  // Danh sách chỉ gồm người ở cùng, không tính người nộp hồ sơ (backend: độ dài + 1 = số người ở).
  if (details.occupantsDetail.length !== details.occupants - 1) {
    return 'Thêm thông tin cho đủ số người ở cùng (không tính bạn).'
  }
  const year = today.getFullYear()
  const incomplete = details.occupantsDetail.some(
    item =>
      !item.fullName.trim() ||
      !Number.isInteger(item.birthYear) ||
      item.birthYear < 1900 ||
      item.birthYear > year ||
      !item.relationship.trim()
  )
  return incomplete
    ? 'Vui lòng nhập tên, năm sinh và quan hệ của từng người ở cùng.'
    : undefined
}

function validateEmergencyContact(
  contact: MobileEmergencyContact
): string | undefined {
  const values = [contact.fullName, contact.relationship, contact.phone].map(
    value => value.trim()
  )
  const anyFilled = values.some(value => value.length > 0)
  const anyEmpty = values.some(value => value.length === 0)
  return anyFilled && anyEmpty
    ? 'Nhập đủ tên, mối quan hệ và số điện thoại liên hệ khẩn cấp.'
    : undefined
}

export function validateRentalDetails(
  details: RentalDetails,
  config?: Partial<MobileRentalStep1Config>,
  apartmentMaxOccupants?: number | null,
  now: Date = new Date()
): RentalDetailsErrors {
  const errors: RentalDetailsErrors = {}
  const today = startOfDay(now)
  const minOccupants = config?.minOccupants ?? 1
  const { max, fromApartment } = resolveOccupantLimit(
    config?.maxOccupants,
    apartmentMaxOccupants
  )

  if (details.occupants < minOccupants || details.occupants > max) {
    errors.occupants =
      fromApartment && details.occupants > max
        ? `Căn hộ này cho phép tối đa ${max} người ở.`
        : `Số người ở phải từ ${minOccupants} đến ${max}.`
  }

  const moveInError = validateMoveInDate(details.moveInDate, config, today)
  if (moveInError) errors.moveInDate = moveInError

  const occupation = details.occupation.trim()
  if (!occupation || occupation.length > OCCUPATION_MAX_LENGTH) {
    errors.occupation = `Vui lòng nhập nghề nghiệp (1 đến ${OCCUPATION_MAX_LENGTH} ký tự).`
  }

  const notesMax = getNotesMaxLength(config)
  if ((config?.allowNotes ?? true) && details.notes.trim().length > notesMax) {
    errors.notes = `Ghi chú không được vượt quá ${notesMax} ký tự.`
  }

  const detailError = validateOccupantsDetail(details, today)
  if (detailError) errors.occupantsDetail = detailError

  const emergencyError = validateEmergencyContact(details.emergencyContact)
  if (emergencyError) errors.emergencyContact = emergencyError

  return errors
}

/** Các field tuỳ chọn của bước 1; bỏ khỏi payload khi người dùng không khai. */
export function buildOptionalApplicationFields(
  details: RentalDetails,
  allowNotes: boolean
): Pick<
  MobileRentalApplicationInput,
  | 'notes'
  | 'occupantsDetail'
  | 'vehicles'
  | 'emergencyContact'
  | 'viewingBookingId'
> {
  const notes = details.notes.trim()
  const contact = details.emergencyContact
  const hasContact = [
    contact.fullName,
    contact.relationship,
    contact.phone,
  ].some(value => value.trim())
  const vehicles: MobileRentalVehicle[] = VEHICLE_OPTIONS.flatMap(
    ({ type }) => {
      const quantity = details.vehicleCounts[type]
      return quantity > 0 ? [{ type, quantity }] : []
    }
  )
  const viewingBookingId = details.viewingBookingId.trim()
  return {
    ...(allowNotes && notes ? { notes } : {}),
    ...(details.occupantsDetail.length > 0
      ? {
          occupantsDetail: details.occupantsDetail.map(item => ({
            fullName: item.fullName.trim(),
            birthYear: item.birthYear,
            relationship: item.relationship.trim(),
          })),
        }
      : {}),
    ...(vehicles.length > 0 ? { vehicles } : {}),
    ...(hasContact
      ? {
          emergencyContact: {
            fullName: contact.fullName.trim(),
            relationship: contact.relationship.trim(),
            phone: contact.phone.trim(),
          },
        }
      : {}),
    ...(viewingBookingId ? { viewingBookingId } : {}),
  }
}
