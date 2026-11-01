export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value)
}

const VND_PER_MILLION = 1_000_000

/** Giá thuê đầy đủ, khớp web: `500.000 ₫/tháng` (đầu vào tính bằng triệu đồng). */
export function formatMonthlyRent(valueInMillions: number): string {
  const vnd = Math.round(valueInMillions * VND_PER_MILLION)
  return `${vnd.toLocaleString('vi-VN')} ₫/tháng`
}

export function maskCitizenId(value: string): string {
  if (value.length < 8) return value
  return `${value.slice(0, 4)} •••• ${value.slice(-4)}`
}

export function shortenHash(value: string): string {
  if (value.length <= 16) return value
  return `${value.slice(0, 8)}...${value.slice(-6)}`
}

/**
 * Định dạng ngày theo chuẩn Việt Nam dd/MM/yyyy, múi giờ Asia/Ho_Chi_Minh.
 * Giá trị rỗng hoặc không hợp lệ trả về '—'.
 */
export function formatDate(
  value: string | number | Date | null | undefined
): string {
  if (!value) return '—'
  const date =
    typeof value === 'string' || typeof value === 'number'
      ? new Date(value)
      : value
  if (isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}
