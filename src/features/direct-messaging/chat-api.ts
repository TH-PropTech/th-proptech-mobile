import { apiClient } from '@/shared/api/api-client'

export interface ChatMessage {
  id: string
  conversationId: string
  senderId: string
  content: string
  clientMessageId: string
  createdAt: string
}

export interface ConversationSummary {
  id: string
  apartmentId: string
  apartmentTitle: string
  apartmentImage: string | null
  otherUserId: string
  otherUserName: string
  myRole: 'tenant' | 'landlord'
  lastMessage: { content: string; senderId: string; createdAt: string } | null
  unreadCount: number
  updatedAt: string
}

const path = (id: string): string => `/conversations/${encodeURIComponent(id)}`

export const openConversation = (
  apartmentId: string
): Promise<ConversationSummary> =>
  apiClient.post<ConversationSummary>('/conversations', { apartmentId })

export const listConversations = (): Promise<ConversationSummary[]> =>
  apiClient.get<ConversationSummary[]>('/conversations')

export const listMessages = (
  conversationId: string,
  after?: string
): Promise<ChatMessage[]> =>
  apiClient.get<ChatMessage[]>(
    `${path(conversationId)}/messages${after ? `?after=${encodeURIComponent(after)}` : ''}`
  )

export const sendMessage = (
  conversationId: string,
  content: string,
  clientMessageId: string
): Promise<ChatMessage> =>
  apiClient.post<ChatMessage>(`${path(conversationId)}/messages`, {
    content,
    clientMessageId,
  })

export const markConversationRead = (conversationId: string): Promise<void> =>
  apiClient.patch<void>(`${path(conversationId)}/read`, {})
