import React, { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useApp } from '@/hooks/use-app'
import {
  addTicketMessageMobile,
  closeSupportTicketMobile,
  getSupportTicketDetailMobile,
  type MobileSupportTicket,
  type MobileTicketMessage,
} from '../api/support-ticket-api'
import { themeColors } from '@/shared/config/theme'
import { KeyboardSafeView } from '@/shared/ui/keyboard-safe-view'

interface TicketConversationModalProps {
  ticketId: string | null
  onClose: () => void
  onClosed?: (ticket: MobileSupportTicket) => void
}

export function TicketConversationModal({
  ticketId,
  onClose,
  onClosed,
}: TicketConversationModalProps): React.ReactElement {
  const { showToast } = useApp()
  const [messages, setMessages] = useState<MobileTicketMessage[]>([])
  const [reply, setReply] = useState('')
  const [loading, setLoading] = useState(false)
  const [ticket, setTicket] = useState<MobileSupportTicket | null>(null)

  useEffect(() => {
    if (!ticketId) return
    setLoading(true)
    getSupportTicketDetailMobile(ticketId)
      .then(result => {
        setTicket(result.ticket)
        setMessages(result.messages)
      })
      .catch((error: unknown) =>
        showToast(
          error instanceof Error ? error.message : 'Không thể tải hội thoại',
          'error'
        )
      )
      .finally(() => setLoading(false))
  }, [showToast, ticketId])

  const closeTicket = async (): Promise<void> => {
    if (!ticketId) return
    try {
      const updated = await closeSupportTicketMobile(ticketId)
      setTicket(updated)
      onClosed?.(updated)
      showToast('ÄÃ£ Ä‘Ã³ng yÃªu cáº§u há»— trá»£', 'success')
    } catch (error: unknown) {
      showToast(
        error instanceof Error
          ? error.message
          : 'KhÃ´ng thá»ƒ Ä‘Ã³ng yÃªu cáº§u',
        'error'
      )
    }
  }

  const sendReply = async (): Promise<void> => {
    if (!ticketId || !reply.trim()) return
    try {
      const message = await addTicketMessageMobile(ticketId, reply.trim())
      setMessages(current => [...current, message])
      setReply('')
      showToast('Đã gửi phản hồi', 'success')
    } catch (error: unknown) {
      showToast(
        error instanceof Error ? error.message : 'Không thể gửi phản hồi',
        'error'
      )
    }
  }

  return (
    <Modal
      visible={Boolean(ticketId)}
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardSafeView className="flex-1 bg-bg p-5 pt-14">
        <View className="flex-row items-center justify-between border-b border-border pb-4">
          <Text className="text-base font-bold text-fg">Trao đổi hỗ trợ</Text>
          <Pressable accessibilityRole="button" onPress={onClose}>
            <Ionicons name="close" size={22} color={themeColors.muted} />
          </Pressable>
          {ticket && ticket.status !== 'closed' ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => void closeTicket()}
              className="rounded-lg border border-border px-2 py-1"
            >
              <Text className="text-[11px] font-bold text-primary">ÄÃ³ng</Text>
            </Pressable>
          ) : null}
        </View>
        {loading ? (
          <ActivityIndicator className="mt-8" color={themeColors.primary} />
        ) : (
          <ScrollView className="flex-1 py-4">
            {messages.map(message => (
              <View
                key={message._id}
                className="mb-3 rounded-2xl border border-border bg-surface p-3"
              >
                <Text className="text-[10px] font-bold uppercase text-muted">
                  {message.senderRole}
                </Text>
                <Text className="mt-1 text-xs leading-5 text-fg">
                  {message.content}
                </Text>
              </View>
            ))}
          </ScrollView>
        )}
        <View className="flex-row items-end gap-2 border-t border-border pt-3">
          <TextInput
            value={reply}
            onChangeText={setReply}
            multiline
            className="min-h-11 flex-1 rounded-xl border border-border bg-surface p-3 text-xs text-fg"
          />
          <Pressable
            accessibilityRole="button"
            onPress={sendReply}
            className="h-11 w-11 items-center justify-center rounded-xl bg-primary"
          >
            <Ionicons name="send" size={18} color="white" />
          </Pressable>
        </View>
      </KeyboardSafeView>
    </Modal>
  )
}
