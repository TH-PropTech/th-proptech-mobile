/** Đơn giá điện/nước/dịch vụ do hai bên thỏa thuận; phản chiếu lease-terms-fields của web. */
export interface UtilityRates {
  electricityPerKwh: number
  waterPerM3: number
  serviceFeeMonthly: number
  note?: string
}

export const UTILITY_RATE_MAX = 10_000_000
export const UTILITY_NOTE_MAX_LENGTH = 500

export const UTILITY_NOTE =
  'Đơn giá do hai bên thỏa thuận và ghi vào hợp đồng; hệ thống không áp bảng giá nhà nước. Tiền điện, nước và dịch vụ được tính vào lúc bàn giao lại nhà khi hết hợp đồng, theo chỉ số công tơ và ảnh công tơ trong biên bản nhận nhà và trả nhà.'

/** Nhập một ô thì các ô còn lại coi là 0; xóa hết thì bỏ đơn giá (undefined). */
export function nextUtilityRates(
  current: UtilityRates | undefined,
  patch: Partial<UtilityRates>
): UtilityRates | undefined {
  const merged: UtilityRates = {
    electricityPerKwh: 0,
    waterPerM3: 0,
    serviceFeeMonthly: 0,
    ...current,
    ...patch,
  }
  const hasNote = Boolean(merged.note?.trim())
  if (
    merged.electricityPerKwh === 0 &&
    merged.waterPerM3 === 0 &&
    merged.serviceFeeMonthly === 0 &&
    !hasNote
  ) {
    return undefined
  }
  if (hasNote) return merged
  const { note: _note, ...withoutNote } = merged
  return withoutNote
}

export function utilityRatesProblem(
  rates: UtilityRates | undefined
): string | null {
  if (!rates) return null
  for (const [label, value] of [
    ['điện', rates.electricityPerKwh],
    ['nước', rates.waterPerM3],
    ['dịch vụ', rates.serviceFeeMonthly],
  ] as const) {
    if (value < 0) return `Đơn giá ${label} không được âm`
    if (value > UTILITY_RATE_MAX) return `Đơn giá ${label} vượt mức cho phép`
  }
  return null
}
