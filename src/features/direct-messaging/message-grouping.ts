import type { ChatMessage } from './chat-api'

export interface GroupedMessageMeta {
  message: ChatMessage
  showDateDivider: boolean
  dateLabel: string
  isGroupStart: boolean
  showTimestamp: boolean
}

function toLocalDayKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function toLocalMinuteKey(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${toLocalDayKey(date)} ${hh}:${mm}`
}

/** Định dạng nhãn phân tách ngày (`Hôm nay`, `Hôm qua`, hoặc `dd/MM/yyyy`). */
export function formatDateDivider(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''

  const dayKey = toLocalDayKey(date)
  if (dayKey === toLocalDayKey(now)) return 'Hôm nay'

  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (dayKey === toLocalDayKey(yesterday)) return 'Hôm qua'

  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${day}/${month}/${date.getFullYear()}`
}

/** Gom nhóm tin nhắn liên tiếp cùng người gửi trong cùng phút và đánh dấu phân tách ngày. */
export function groupMessages(
  messages: readonly ChatMessage[],
  options?: {
    pending?: ReadonlySet<string>
    failed?: ReadonlySet<string>
    now?: Date
  }
): GroupedMessageMeta[] {
  const pending = options?.pending
  const failed = options?.failed
  const now = options?.now ?? new Date()

  return messages.map((message, index) => {
    const prev = index > 0 ? messages[index - 1] : null
    const next = index < messages.length - 1 ? messages[index + 1] : null

    const currentDate = new Date(message.createdAt)
    const prevDate = prev ? new Date(prev.createdAt) : null
    const nextDate = next ? new Date(next.createdAt) : null

    const currentDayKey = Number.isNaN(currentDate.getTime())
      ? ''
      : toLocalDayKey(currentDate)
    const prevDayKey =
      prevDate && !Number.isNaN(prevDate.getTime())
        ? toLocalDayKey(prevDate)
        : ''

    const showDateDivider = !prev || currentDayKey !== prevDayKey
    const dateLabel = showDateDivider
      ? formatDateDivider(message.createdAt, now)
      : ''

    const currentMinKey = Number.isNaN(currentDate.getTime())
      ? ''
      : toLocalMinuteKey(currentDate)
    const prevMinKey =
      prevDate && !Number.isNaN(prevDate.getTime())
        ? toLocalMinuteKey(prevDate)
        : ''
    const nextMinKey =
      nextDate && !Number.isNaN(nextDate.getTime())
        ? toLocalMinuteKey(nextDate)
        : ''

    const sameAsPrev =
      Boolean(prev) &&
      prev?.senderId === message.senderId &&
      currentMinKey !== '' &&
      currentMinKey === prevMinKey

    const sameAsNext =
      Boolean(next) &&
      next?.senderId === message.senderId &&
      currentMinKey !== '' &&
      currentMinKey === nextMinKey

    const isPendingOrFailed =
      Boolean(pending?.has(message.clientMessageId)) ||
      Boolean(failed?.has(message.clientMessageId))

    return {
      message,
      showDateDivider,
      dateLabel,
      isGroupStart: !sameAsPrev,
      showTimestamp: !sameAsNext || isPendingOrFailed,
    }
  })
}
