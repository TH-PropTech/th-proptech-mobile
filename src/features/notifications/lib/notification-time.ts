const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

const pad = (value: number): string => String(value).padStart(2, '0')

/**
 * Thời gian hiển thị của thông báo. Tự định dạng thay vì dùng `toLocaleString`
 * vì kết quả của ICU khác nhau giữa thiết bị (Hermes) và môi trường test.
 */
export function formatNotificationTime(
  createdAt: string,
  now: Date = new Date()
): string {
  const created = new Date(createdAt)
  if (Number.isNaN(created.getTime())) return ''

  const elapsed = now.getTime() - created.getTime()
  if (elapsed < MINUTE_MS) return 'Vừa xong'
  if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)} phút trước`
  if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)} giờ trước`

  const date = `${pad(created.getDate())}/${pad(created.getMonth() + 1)}/${created.getFullYear()}`
  return `${date} ${pad(created.getHours())}:${pad(created.getMinutes())}`
}
