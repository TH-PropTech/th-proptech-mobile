import { useCallback, useEffect, useRef, useState } from 'react'
import { realtime } from '@/shared/realtime/realtime-client'
import {
  listMessages,
  markConversationRead,
  sendMessage,
  type ChatMessage,
} from './chat-api'
import {
  lastSavedMessageId,
  mergeMessages,
  newClientMessageId,
  parseChatEvent,
} from './chat-state'

const POLL_INTERVAL_MS = 15_000

/**
 * Một hội thoại trên mobile: tải tin, nghe `chat:message` qua WebSocket, lấy bù khi
 * kết nối lại; hỏi lại server mỗi 15 giây phòng khi socket không mở được.
 */
export function useChatThread(
  conversationId: string,
  currentUserId: string | null
): {
  messages: ChatMessage[]
  failed: ReadonlySet<string>
  pending: ReadonlySet<string>
  loading: boolean
  send: (text: string) => void
  retry: (clientMessageId: string) => void
} {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [failed, setFailed] = useState<Set<string>>(new Set())
  const [pending, setPending] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const ref = useRef<ChatMessage[]>([])
  useEffect(() => {
    ref.current = messages
  }, [messages])

  const markRead = useCallback(() => {
    void markConversationRead(conversationId).catch(() => undefined)
  }, [conversationId])

  const catchUp = useCallback(() => {
    void listMessages(conversationId, lastSavedMessageId(ref.current))
      .then(items => {
        if (items.length === 0) return
        setMessages(current => mergeMessages(current, items))
        markRead()
      })
      .catch(() => undefined)
  }, [conversationId, markRead])

  useEffect(() => {
    let active = true
    listMessages(conversationId)
      .then(items => {
        if (!active) return
        setMessages(items)
        markRead()
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false)
      })
    const off = realtime.on(
      'chat:message',
      data => {
        const event = parseChatEvent(data)
        if (!event || event.conversationId !== conversationId) return
        setMessages(current => mergeMessages(current, [event.message]))
        if (event.message.senderId !== currentUserId) markRead()
      },
      catchUp
    )
    const poll = setInterval(catchUp, POLL_INTERVAL_MS)
    return () => {
      active = false
      off()
      clearInterval(poll)
    }
  }, [conversationId, currentUserId, markRead, catchUp])

  const deliver = useCallback(
    (content: string, clientMessageId: string) => {
      setPending(current => new Set(current).add(clientMessageId))
      setFailed(current => {
        const next = new Set(current)
        next.delete(clientMessageId)
        return next
      })
      sendMessage(conversationId, content, clientMessageId)
        .then(saved => setMessages(current => mergeMessages(current, [saved])))
        .catch(() =>
          setFailed(current => new Set(current).add(clientMessageId))
        )
        .finally(() =>
          setPending(current => {
            const next = new Set(current)
            next.delete(clientMessageId)
            return next
          })
        )
    },
    [conversationId]
  )

  const send = useCallback(
    (text: string) => {
      const content = text.trim()
      if (!content || !currentUserId) return
      const clientMessageId = newClientMessageId()
      setMessages(current =>
        mergeMessages(current, [
          {
            id: `local-${clientMessageId}`,
            conversationId,
            senderId: currentUserId,
            content,
            clientMessageId,
            createdAt: new Date().toISOString(),
          },
        ])
      )
      deliver(content, clientMessageId)
    },
    [conversationId, currentUserId, deliver]
  )

  const retry = useCallback(
    (clientMessageId: string) => {
      const message = ref.current.find(
        item => item.clientMessageId === clientMessageId
      )
      if (message) deliver(message.content, clientMessageId)
    },
    [deliver]
  )

  return { messages, failed, pending, loading, send, retry }
}
