export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatMonthlyRent(valueInMillions: number): string {
  return `${valueInMillions} triệu/tháng`
}

export function maskCitizenId(value: string): string {
  if (value.length < 8) return value
  return `${value.slice(0, 4)} •••• ${value.slice(-4)}`
}

export function shortenHash(value: string): string {
  if (value.length <= 16) return value
  return `${value.slice(0, 8)}...${value.slice(-6)}`
}
