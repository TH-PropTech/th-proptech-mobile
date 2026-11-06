export const METER_PHOTOS_MAX = 3

export interface HandoverFormValues {
  electricity: string
  water: string
  keyCount: string
}

export type HandoverFormErrors = Partial<
  Record<'electricity' | 'water' | 'keyCount', string>
>

const toWholeNumber = (value: string): number | null => {
  const text = value.trim()
  return /^\d+$/.test(text) ? Number(text) : null
}

export function parseWholeNumber(value: string): number | null {
  return toWholeNumber(value)
}

/** Kiểm biên bản nhận nhà trước khi gửi: chỉ số nguyên không âm, ảnh công tơ là tùy chọn. */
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
  return errors
}
