import { formatVndDigits } from '@/shared/lib/format'

export type StatusVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'muted'
  | 'primary'

const STATUS_CONFIG: Record<string, { text: string; variant: StatusVariant }> =
  {
    pending: { text: 'Chờ duyệt', variant: 'warning' },
    available: { text: 'Hoạt động', variant: 'success' },
    rejected: { text: 'Bị từ chối', variant: 'danger' },
    expired: { text: 'Hết hạn', variant: 'muted' },
    unavailable: { text: 'Tạm ẩn', variant: 'muted' },
    updating: { text: 'Đang cập nhật', variant: 'warning' },
    rented: { text: 'Đã cho thuê', variant: 'primary' },
  }

export function getStatusConfig(status: unknown): {
  text: string
  variant: StatusVariant
} {
  return (
    (typeof status === 'string' ? STATUS_CONFIG[status] : undefined) ?? {
      text: 'Không xác định',
      variant: 'muted',
    }
  )
}

export function formatListingPrice(value: unknown): string {
  const n = Number(value)
  if (value === null || value === '' || !Number.isFinite(n))
    return 'Chưa cập nhật'
  return `${formatVndDigits(String(Math.round(n)))} ₫/tháng`
}

/** Nhận số hoặc chuỗi (có thể đã kèm "m²"); không lặp đơn vị. */
export function formatListingArea(value: unknown): string {
  const n = parseFloat(String(value ?? '').replace(',', '.'))
  if (!Number.isFinite(n)) return 'Chưa cập nhật'
  return `${n} m²`
}
