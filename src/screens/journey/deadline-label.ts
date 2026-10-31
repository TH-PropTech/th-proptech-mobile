export interface DeadlineNote {
  overdue: boolean
  label: string
}

function formatDate(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`
}

/** Hạn đã qua thì "Đã quá hạn"; còn hạn hoặc không có/sai định dạng thì không báo quá hạn. */
export function describeDeadline(
  dueAt: string | undefined,
  now: Date = new Date()
): DeadlineNote | null {
  if (!dueAt) return null
  const due = new Date(dueAt)
  if (Number.isNaN(due.getTime())) return null
  const text = formatDate(due)
  return due.getTime() < now.getTime()
    ? { overdue: true, label: `Đã quá hạn (hạn ${text})` }
    : { overdue: false, label: `Hạn thanh toán ${text}` }
}
