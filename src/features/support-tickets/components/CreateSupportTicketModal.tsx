import React, { useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useApp } from '@/hooks/use-app'
import { createSupportTicketMobile } from '../api/support-ticket-api'
import { themeColors } from '@/shared/config/theme'
import { KeyboardSafeView } from '@/shared/ui/keyboard-safe-view'

interface CreateSupportTicketModalProps {
  visible: boolean
  onClose: () => void
  onSuccess: () => void
}

export function CreateSupportTicketModal({
  visible,
  onClose,
  onSuccess,
}: CreateSupportTicketModalProps): React.ReactElement {
  const { showToast } = useApp()
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (): Promise<void> => {
    if (!subject.trim() || description.trim().length < 10) {
      showToast('Nhập tiêu đề và mô tả tối thiểu 10 ký tự', 'error')
      return
    }
    try {
      setLoading(true)
      await createSupportTicketMobile({
        category: 'technical',
        priority: 'normal',
        subject: subject.trim(),
        description: description.trim(),
      })
      setSubject('')
      setDescription('')
      showToast('Đã tạo yêu cầu và bắt đầu theo dõi SLA', 'success')
      onClose()
      onSuccess()
    } catch (error: unknown) {
      showToast(
        error instanceof Error ? error.message : 'Không thể tạo yêu cầu hỗ trợ',
        'error'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardSafeView className="flex-1 justify-end bg-black/50">
        <View className="rounded-t-3xl bg-surface p-5">
          <View className="mb-4 flex-row items-center justify-between border-b border-border pb-4">
            <Text className="text-base font-bold text-fg">
              Tạo yêu cầu hỗ trợ
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              className="p-1"
            >
              <Ionicons name="close" size={22} color={themeColors.muted} />
            </Pressable>
          </View>
          <Text className="mb-1 text-xs font-bold text-muted">Tiêu đề</Text>
          <TextInput
            value={subject}
            onChangeText={setSubject}
            className="mb-3 rounded-xl border border-border p-3 text-xs text-fg"
          />
          <Text className="mb-1 text-xs font-bold text-muted">
            Mô tả chi tiết
          </Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            className="min-h-24 rounded-xl border border-border p-3 text-xs text-fg"
          />
          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={submit}
            className="mt-4 items-center rounded-xl bg-primary py-3 active:opacity-90"
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-xs font-bold text-white">Gửi yêu cầu</Text>
            )}
          </Pressable>
        </View>
      </KeyboardSafeView>
    </Modal>
  )
}
