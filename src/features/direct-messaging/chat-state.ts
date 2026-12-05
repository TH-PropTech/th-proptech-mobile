import type { ChatMessage } from './chat-api'

/** Gộp tin mới: bỏ trùng theo `id` hoặc `clientMessageId`, giữ thứ tự gửi. */
export function mergeMessages(
  current: readonly ChatMessage[],
  incoming: readonly ChatMessage[]
): ChatMessage[] {
  const result = [...current]
  for (const message of incoming) {
    const index = result.findIndex(
      item =>
        item.id === message.id ||
        item.clientMessageId === message.clientMessageId
    )
    if (index >= 0) result[index] = message
    else result.push(message)
  }
  return result.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function parseChatEvent(
  data: unknown
): { conversationId: string; message: ChatMessage } | null {
  if (typeof data !== 'object' || data === null) return null
  const { conversationId, message } = data as Record<string, unknown>
  if (typeof conversationId !== 'string') return null
  if (typeof message !== 'object' || message === null) return null
  const m = message as Record<string, unknown>
  if (
    typeof m.id !== 'string' ||
    typeof m.senderId !== 'string' ||
    typeof m.content !== 'string' ||
    typeof m.clientMessageId !== 'string' ||
    typeof m.createdAt !== 'string'
  ) {
    return null
  }
  return { conversationId, message: message as ChatMessage }
}

export function newClientMessageId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

/** Tin thật cuối cùng (bỏ tin tạm `local-`) để lấy bù bằng `after`. */
export function lastSavedMessageId(
  messages: readonly ChatMessage[]
): string | undefined {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const item = messages[i]
    if (item && !item.id.startsWith('local-')) return item.id
  }
  return undefined
}
