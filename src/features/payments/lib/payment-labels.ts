const RENT_PERIOD = /^Rent (\d{4})-(0[1-9]|1[0-2])$/
const PERIOD_PATTERN = /\b(\d{4})-(0[1-9]|1[0-2])\b/g

/** Việt hóa nhãn kỳ tiền backend gửi (`Rent 2028-05`) và chuẩn hóa kỳ `YYYY-MM` -> `MM/YYYY`. */
export function formatPaymentDescription(
  description: string | null | undefined
): string {
  const text = description?.trim() ?? ''
  const match = RENT_PERIOD.exec(text)
  return match
    ? `Tiền thuê tháng ${match[2]}/${match[1]}`
    : text.replace(PERIOD_PATTERN, '$2/$1')
}
