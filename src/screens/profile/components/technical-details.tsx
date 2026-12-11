import React, { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { themeColors } from '@/shared/config/theme'

export interface TechnicalDetailsProps {
  label?: string
  value: string
}

/**
 * Hiển thị mã kỹ thuật (mã băm, mã hợp đồng, mã giao dịch) trong khối đóng mặc định
 * Bảng chính chỉ hiện chuỗi rút gọn.
 */
export function TechnicalDetails({
  label = 'Thông tin chi tiết',
  value,
}: TechnicalDetailsProps): React.ReactElement {
  const [expanded, setExpanded] = useState(false)
  const shortValue =
    value.length > 16 ? `${value.slice(0, 8)}…${value.slice(-6)}` : value

  return (
    <View className="gap-1">
      <Text className="font-mono text-[11px] text-primary" numberOfLines={1}>
        {shortValue}
      </Text>
      <Pressable
        accessibilityRole="button"
        hitSlop={6}
        onPress={() => setExpanded(prev => !prev)}
        className="flex-row items-center gap-1 py-1.5"
      >
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={13}
          color={themeColors.muted}
        />
        <Text className="text-[11px] text-muted font-medium">{label}</Text>
      </Pressable>
      {expanded ? (
        <View className="bg-surface-muted/60 border border-border/80 rounded-lg p-2.5 gap-1 mt-0.5">
          <Text className="text-[10px] text-muted font-bold uppercase">
            Mã định danh đầy đủ
          </Text>
          <Text selectable className="font-mono text-[11px] text-fg break-all">
            {value}
          </Text>
        </View>
      ) : null}
    </View>
  )
}
