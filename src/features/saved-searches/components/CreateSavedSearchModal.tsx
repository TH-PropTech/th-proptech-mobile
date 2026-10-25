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
import { createSavedSearchMobile } from '../api/saved-search-api'
import { themeColors } from '@/shared/config/theme'
import { KeyboardSafeView } from '@/shared/ui/keyboard-safe-view'

interface CreateSavedSearchModalProps {
  visible: boolean
  onClose: () => void
  onSuccess: () => void
}

export function CreateSavedSearchModal({
  visible,
  onClose,
  onSuccess,
}: CreateSavedSearchModalProps): React.ReactElement {
  const { showToast } = useApp()
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (): Promise<void> => {
    if (!name.trim()) {
      showToast('Vui lòng đặt tên cho bộ lọc', 'error')
      return
    }
    try {
      setLoading(true)
      await createSavedSearchMobile({
        name: name.trim(),
        filters: {
          ...(city.trim() ? { city: city.trim() } : {}),
          ...(Number(maxPrice) > 0 ? { maxPrice: Number(maxPrice) } : {}),
        },
        alertEnabled: true,
      })
      setName('')
      setCity('')
      setMaxPrice('')
      showToast('Đã lưu bộ lọc và bật cảnh báo', 'success')
      onClose()
      onSuccess()
    } catch (error: unknown) {
      showToast(
        error instanceof Error ? error.message : 'Không thể lưu bộ lọc',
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
              Lưu tìm kiếm mới
            </Text>
            <Pressable accessibilityRole="button" onPress={onClose}>
              <Ionicons name="close" size={22} color={themeColors.muted} />
            </Pressable>
          </View>
          <Text className="mb-1 text-xs font-bold text-muted">Tên bộ lọc</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            className="mb-3 rounded-xl border border-border p-3 text-xs text-fg"
          />
          <Text className="mb-1 text-xs font-bold text-muted">
            Tỉnh / thành phố
          </Text>
          <TextInput
            value={city}
            onChangeText={setCity}
            className="mb-3 rounded-xl border border-border p-3 text-xs text-fg"
          />
          <Text className="mb-1 text-xs font-bold text-muted">
            Giá tối đa (triệu đồng / tháng)
          </Text>
          <TextInput
            value={maxPrice}
            onChangeText={setMaxPrice}
            keyboardType="decimal-pad"
            className="rounded-xl border border-border p-3 text-xs text-fg"
          />
          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={submit}
            className="mt-4 items-center rounded-xl bg-primary py-3"
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-xs font-bold text-white">
                Lưu và bật cảnh báo
              </Text>
            )}
          </Pressable>
        </View>
      </KeyboardSafeView>
    </Modal>
  )
}
