import React, { useState } from 'react'
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { createSafetyReportMobile } from '../api/safety-report-api'
import { useApp } from '@/hooks/use-app'
import { themeColors } from '@/shared/config/theme'
import { KeyboardSafeView } from '@/shared/ui/keyboard-safe-view'

export type SafetyReportCategory =
  | 'fake_listing'
  | 'external_payment'
  | 'wrong_info'
  | 'harassment'
  | 'spam'
  | 'danger'

interface ReportFormModalProps {
  visible: boolean
  targetType: 'listing' | 'user' | 'message'
  targetId: string
  targetTitle?: string
  onClose: () => void
  onSuccess?: () => void
}

const CATEGORIES: { label: string; value: SafetyReportCategory }[] = [
  { label: 'Tin đăng giả mạo', value: 'fake_listing' },
  { label: 'Yêu cầu chuyển tiền ngoài hệ thống', value: 'external_payment' },
  { label: 'Thông tin sai sự thật', value: 'wrong_info' },
  { label: 'Quấy rối / Đe dọa', value: 'harassment' },
  { label: 'Spam / Lừa đảo', value: 'spam' },
  { label: 'Nguy hiểm khẩn cấp', value: 'danger' },
]

export const ReportFormModal: React.FC<ReportFormModalProps> = ({
  visible,
  targetType,
  targetId,
  targetTitle,
  onClose,
  onSuccess,
}) => {
  const { showToast } = useApp()
  const [category, setCategory] = useState<SafetyReportCategory>('fake_listing')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (): Promise<void> => {
    if (description.trim().length < 10) {
      showToast('Vui lòng nhập chi tiết báo cáo tối thiểu 10 ký tự', 'error')
      return
    }

    try {
      setLoading(true)
      const payload: Parameters<typeof createSafetyReportMobile>[0] = {
        targetType,
        targetId,
        category,
        description: description.trim(),
      }
      if (targetTitle) payload.targetTitle = targetTitle

      await createSafetyReportMobile(payload)
      showToast('Báo cáo đã được gửi tới bộ phận kiểm duyệt', 'success')
      setDescription('')
      onClose()
      onSuccess?.()
    } catch (error: unknown) {
      showToast(
        error instanceof Error ? error.message : 'Không thể gửi báo cáo',
        'error'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardSafeView className="flex-1 bg-black/50 justify-end">
        <View className="bg-surface rounded-t-3xl p-5 max-h-[85%]">
          <View className="flex-row items-center justify-between pb-4 border-b border-border">
            <Text className="font-bold text-base text-fg">
              Báo cáo an toàn & Vi phạm
            </Text>
            <Pressable onPress={onClose} className="p-1">
              <Ionicons name="close" size={22} color={themeColors.muted} />
            </Pressable>
          </View>

          <ScrollView className="my-3">
            <Text className="font-bold text-xs text-muted mb-2">
              Lý do báo cáo
            </Text>
            <View className="gap-2 mb-4">
              {CATEGORIES.map(cat => (
                <Pressable
                  key={cat.value}
                  onPress={() => setCategory(cat.value)}
                  className={`flex-row items-center p-3 rounded-xl border ${
                    category === cat.value
                      ? 'border-primary bg-primary-soft/20'
                      : 'border-border bg-surface-muted/30'
                  }`}
                >
                  <Ionicons
                    name={
                      category === cat.value
                        ? 'radio-button-on'
                        : 'radio-button-off'
                    }
                    size={18}
                    color={
                      category === cat.value
                        ? themeColors.primary
                        : themeColors.muted
                    }
                  />
                  <Text
                    className={`ml-2 text-xs font-semibold ${
                      category === cat.value ? 'text-primary' : 'text-fg'
                    }`}
                  >
                    {cat.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text className="font-bold text-xs text-muted mb-1">
              Chi tiết vi phạm
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Mô tả cụ thể hành vi vi phạm..."
              multiline
              numberOfLines={4}
              className="border border-border rounded-xl p-3 text-xs text-fg bg-surface-muted/20 min-h-[100px] mb-4"
              textAlignVertical="top"
            />

            <Pressable
              onPress={handleSubmit}
              disabled={loading}
              className="bg-primary rounded-xl py-3 items-center active:opacity-90"
            >
              {loading ? (
                <ActivityIndicator color={themeColors.onPrimary} size="small" />
              ) : (
                <Text className="font-bold text-xs text-white">
                  Gửi báo cáo ngay
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardSafeView>
    </Modal>
  )
}
