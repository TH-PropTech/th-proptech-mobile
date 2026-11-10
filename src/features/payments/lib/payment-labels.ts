const RENT_PERIOD = /^Rent (\d{4})-(0[1-9]|1[0-2])$/

/** Việt hóa nhãn kỳ tiền backend gửi (`Rent 2028-05`); chuỗi khác giữ nguyên. */
export function formatPaymentDescription(
  description: string | null | undefined
): string {
  const text = description?.trim() ?? ''
  const match = RENT_PERIOD.exec(text)
  return match ? `Tiền thuê tháng ${match[2]}/${match[1]}` : text
}
