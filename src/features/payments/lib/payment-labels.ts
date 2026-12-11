import { formatPeriodKey } from '@/shared/lib/format'

const RENT_PERIOD = /^Rent (\d{4}-(?:0[1-9]|1[0-2]))$/
const LABELLED_PERIOD = /^(Kỳ thuê|Lãi chậm trả) (\d{4}-(?:0[1-9]|1[0-2]))$/

/** Việt hóa nhãn kỳ tiền backend gửi (`Rent 2028-05`) và chuẩn hóa kỳ `YYYY-MM` -> `MM/YYYY`. */
export function formatPaymentDescription(
  description: string | null | undefined
): string {
  const text = description?.trim() ?? ''
  const match = RENT_PERIOD.exec(text)
  if (match) return `Tiền thuê ${formatPeriodKey(match[1] ?? '')}`
  const labelled = LABELLED_PERIOD.exec(text)
  return labelled
    ? `${labelled[1]} ${formatPeriodKey(labelled[2] ?? '')}`
    : text
}
