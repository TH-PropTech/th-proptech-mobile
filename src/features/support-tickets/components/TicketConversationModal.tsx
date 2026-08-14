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
  getSupportTicketDetailMobile,
  type MobileTicketMessage,
} from '../api/support-ticket-api'
import { themeColors } from '@/shared/config/theme'

interface TicketConversationModalProps {
  ticketId: string | null
  onClose: () => void
}

export function TicketConversationModal({
  ticketId,
  onClose,
}: TicketConversationModalProps): React.ReactElement {
  const { showToast } = useApp()
  const [messages, setMessages] = useState<MobileTicketMessage[]>([])
  const [reply, setReply] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!ticketId) return
    setLoading(true)
    getSupportTicketDetailMobile(ticketId)
      .then(result => setMessages(result.messages))
      .catch((error: unknown) =>
        showToast(
          error instanceof Error ? error.message : 'Không thể tải hội thoại',
          'error'
        )
      )
      .finally(() => setLoading(false))
  }, [showToast, ticketId])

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
      <View className="flex-1 bg-bg p-5 pt-14">
        <View className="flex-row items-center justify-between border-b border-border pb-4">
          <Text className="text-base font-bold text-fg">Trao đổi hỗ trợ</Text>
          <Pressable accessibilityRole="button" onPress={onClose}>
            <Ionicons name="close" size={22} color={themeColors.muted} />
          </Pressable>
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
      </View>
    </Modal>
  )
}
