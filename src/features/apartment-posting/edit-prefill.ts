/** Lấy chuỗi chữ số từ số hoặc chuỗi như "65 m²" / "15.000.000 ₫". Rỗng nếu không có số. */
export function toDigitString(value: unknown): string {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? String(Math.round(value)) : ''
  }
  if (typeof value === 'string') return value.replace(/\D/g, '')
  return ''
}

/** Diện tích có thể là số thập phân: giữ dấu chấm, bỏ chữ/đơn vị. */
export function toAreaString(value: unknown): string {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? String(value) : ''
  }
  if (typeof value === 'string') {
    const match = value.replace(',', '.').match(/\d+(\.\d+)?/)
    return match ? match[0] : ''
  }
  return ''
}
