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

  const city =
    typeof item.filters?.city === 'string' ? item.filters.city : undefined
  const maxPrice =
    typeof item.filters?.maxPrice === 'number' && item.filters.maxPrice > 0
      ? item.filters.maxPrice
      : undefined

  return (
    <View className="bg-surface rounded-2xl p-4 mb-3 border border-border">
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-1 mr-2 gap-1">
          <Text className="font-bold text-sm text-fg" numberOfLines={1}>
            {item.name}
          </Text>
          {city || maxPrice ? (
            <View className="flex-row flex-wrap gap-1.5">
              {city ? (
                <View className="bg-surface-muted border border-border rounded-md px-2 py-0.5">
                  <Text className="text-[11px] text-muted">{city}</Text>
                </View>
              ) : null}
              {maxPrice ? (
                <View className="bg-surface-muted border border-border rounded-md px-2 py-0.5">
                  <Text className="text-[11px] text-muted">
                    Tối đa {maxPrice} triệu/tháng
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
        <View className="flex-row items-center gap-1.5">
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
            hitSlop={4}
            onPress={() => void handleDelete()}
            className="h-11 w-11 items-center justify-center rounded-full bg-surface-muted active:opacity-75"
          >
            <Ionicons
              name="trash-outline"
              size={16}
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
