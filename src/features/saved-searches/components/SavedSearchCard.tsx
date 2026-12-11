import React, { useState } from 'react'
import { View, Text, Switch, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import {
  toggleSavedSearchAlertMobile,
  deleteSavedSearchMobile,
  type MobileSavedSearch,
} from '../api/saved-search-api'
import { useApp } from '@/hooks/use-app'
import { themeColors } from '@/shared/config/theme'

interface SavedSearchCardProps {
  item: MobileSavedSearch
  onDeleted?: (searchId: string) => void
}

export const SavedSearchCard: React.FC<SavedSearchCardProps> = ({
  item,
  onDeleted,
}) => {
  const { showToast } = useApp()
  const [enabled, setEnabled] = useState(item.alertEnabled)

  const handleToggle = async (val: boolean): Promise<void> => {
    setEnabled(val)
    try {
      await toggleSavedSearchAlertMobile(item._id, val)
      showToast(
        val ? 'Đã bật cảnh báo tìm kiếm' : 'Đã tắt cảnh báo tìm kiếm',
        'success'
      )
    } catch (error: unknown) {
      setEnabled(!val)
      showToast(
        error instanceof Error ? error.message : 'Không thể cập nhật cảnh báo',
        'error'
      )
    }
  }

  const handleDelete = async (): Promise<void> => {
    try {
      await deleteSavedSearchMobile(item._id)
      onDeleted?.(item._id)
      showToast('Đã xóa bộ lọc tìm kiếm', 'success')
    } catch (error: unknown) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Không thể xóa bộ lọc tìm kiếm',
        'error'
      )
    }
  }

  return (
    <View className="bg-surface rounded-2xl p-4 mb-3 border border-border">
      <View className="flex-row items-center justify-between mb-2">
        <Text
          className="font-bold text-sm text-fg flex-1 mr-2"
          numberOfLines={1}
        >
          {item.name}
        </Text>
        <View className="flex-row items-center gap-2">
          <Switch
            value={enabled}
            onValueChange={handleToggle}
            trackColor={{
              false: themeColors.border,
              true: themeColors.primary,
            }}
            thumbColor={themeColors.onPrimary}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Xóa bộ lọc"
            onPress={() => void handleDelete()}
            className="h-8 w-8 items-center justify-center rounded-full bg-surface-muted"
          >
            <Ionicons
              name="trash-outline"
              size={15}
              color={themeColors.danger}
            />
          </Pressable>
        </View>
      </View>

      <View className="flex-row items-center justify-between pt-2 border-t border-border/50">
        <View className="flex-row items-center gap-1">
          <Ionicons
            name="notifications-outline"
            size={14}
            color={themeColors.muted}
          />
          <Text className="text-xs text-muted">
            {enabled ? 'Đang bật nhận tin' : 'Đã tắt nhận tin'}
          </Text>
        </View>
        <Text className="font-bold text-xs text-primary">
          {item.matchCount || 0} căn hộ phù hợp
        </Text>
      </View>
    </View>
  )
}
