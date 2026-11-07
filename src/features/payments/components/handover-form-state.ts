export const METER_PHOTOS_MAX = 3

export interface HandoverFormValues {
  electricity: string
  water: string
  keyCount: string
  /** Số ảnh công tơ đã chọn cho từng loại. */
  electricityPhotoCount: number
  waterPhotoCount: number
}

export type HandoverFormErrors = Partial<
  Record<
    'electricity' | 'water' | 'keyCount' | 'electricityPhotos' | 'waterPhotos',
    string
  >
>

export interface MeterPhotoUrls {
  electricity: string[]
  water: string[]
}

/** Dữ liệu ghi biên bản (nhận nhà hoặc trả nhà); ảnh công tơ bắt buộc. */
export interface HandoverFormInput {
  electricity: number
  water: number
  keyCount: number
  notes?: string
  meterPhotos: MeterPhotoUrls
}

const toWholeNumber = (value: string): number | null => {
  const text = value.trim()
  return /^\d+$/.test(text) ? Number(text) : null
}

export function parseWholeNumber(value: string): number | null {
  return toWholeNumber(value)
}

/** Kiểm biên bản trước khi gửi: chỉ số nguyên không âm, mỗi loại công tơ 1–3 ảnh. */
export function validateHandoverForm(
  values: HandoverFormValues
): HandoverFormErrors {
  const errors: HandoverFormErrors = {}
  if (toWholeNumber(values.electricity) === null)
    errors.electricity = 'Vui lòng nhập chỉ số điện (số nguyên).'
  if (toWholeNumber(values.water) === null)
    errors.water = 'Vui lòng nhập chỉ số nước (số nguyên).'
  if (toWholeNumber(values.keyCount) === null)
    errors.keyCount = 'Vui lòng nhập số chìa khóa.'
  if (values.electricityPhotoCount < 1)
    errors.electricityPhotos = 'Vui lòng tải ít nhất một ảnh công tơ điện.'
  if (values.waterPhotoCount < 1)
    errors.waterPhotos = 'Vui lòng tải ít nhất một ảnh công tơ nước.'
  return errors
}

/** Gộp giá trị đã kiểm với URL ảnh đã tải thành payload gửi máy chủ. */
export function buildHandoverInput(
  values: Pick<HandoverFormValues, 'electricity' | 'water' | 'keyCount'> & {
    notes: string
  },
  meterPhotos: MeterPhotoUrls
): HandoverFormInput {
  const notes = values.notes.trim()
  return {
    electricity: parseWholeNumber(values.electricity) ?? 0,
    water: parseWholeNumber(values.water) ?? 0,
    keyCount: parseWholeNumber(values.keyCount) ?? 0,
    ...(notes ? { notes } : {}),
    meterPhotos,
  }
}
