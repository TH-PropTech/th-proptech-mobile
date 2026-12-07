let activeConversationId: string | null = null

/** Hội thoại đang mở trên màn hình; push của hội thoại này không cần hiện banner. */
export function setActiveConversation(id: string | null): void {
  activeConversationId = id
}

export function isConversationActive(
  data: Record<string, unknown> | null | undefined
): boolean {
  return (
    activeConversationId !== null &&
    data?.type === 'chat' &&
    data.conversationId === activeConversationId
  )
}
