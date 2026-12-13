export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value)
}

/** Định dạng tiền VND theo mẫu `1.000.000 ₫` (dấu chấm phân nghìn, ký hiệu `₫`). */
export function formatVnd(value: number): string {
  return `${Math.round(value).toLocaleString('vi-VN')} ₫`
}

const VND_PER_MILLION = 1_000_000

/** Giá thuê đầy đủ, khớp web: `500.000 ₫/tháng` (đầu vào tính bằng triệu đồng). */
export function formatMonthlyRent(valueInMillions: number): string {
  const vnd = Math.round(valueInMillions * VND_PER_MILLION)
  return `${vnd.toLocaleString('vi-VN')} ₫/tháng`
}

/** Số tiền VND đang gõ dở: chỉ giữ chữ số (tối đa 12) để lưu trong form. */
export function sanitizeVndDigits(text: string): string {
  return text.replace(/\D/g, '').slice(0, 12)
}

/** Chuỗi chữ số VND hiển thị có dấu chấm ngăn cách: `12500000` thành `12.500.000`. */
export function formatVndDigits(digits: string): string {
  return digits ? Number(digits).toLocaleString('vi-VN') : ''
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

/** Ngày giờ theo chuẩn Việt Nam `dd/MM/yyyy HH:mm` (24 giờ, không giây), múi giờ Asia/Ho_Chi_Minh. */
export function formatDateTime(
  value: string | number | Date | null | undefined
): string {
  if (!value) return '—'
  const date = new Date(value)
  if (isNaN(date.getTime())) return '—'
  const parts = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const part = (type: string): string =>
    parts.find(item => item.type === type)?.value ?? ''
  return `${part('day')}/${part('month')}/${part('year')} ${part('hour')}:${part('minute')}`
}

/** Kỳ tiền thuê `2026-12` thành `tháng 12/2026`; chuỗi không đúng dạng giữ nguyên. */
export function formatPeriodKey(periodKey: string): string {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(periodKey.trim())
  return match ? `tháng ${match[2]}/${match[1]}` : periodKey
}
