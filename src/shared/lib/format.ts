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
