import React from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { TextField } from '@/shared/ui/text-field'
import { DESIGN_BRIEF_MAX } from './design-request-api'

interface Props {
  enabled: boolean
  brief: string
  onEnabledChange: (enabled: boolean) => void
  onBriefChange: (brief: string) => void
  disabled?: boolean
}

/** Tuỳ chọn gửi kèm yêu cầu thiết kế 3D khi đăng tin (khớp web). */
export function DesignRequestOption({
  enabled,
  brief,
  onEnabledChange,
  onBriefChange,
  disabled = false,
}: Props): React.ReactElement {
  return (
    <View className="gap-3 rounded-xl border border-border bg-white p-4">
      <Text className="font-display font-bold text-sm text-fg">
        Yêu cầu thiết kế 3D (tùy chọn)
      </Text>
      <Text className="font-body text-xs leading-4 text-muted">
        Không gửi yêu cầu thì căn hộ vẫn hiển thị 3D mặc định ngay khi đăng. Nếu
        gửi, nhân viên sẽ dựng thiết kế riêng theo mô tả của bạn và gửi lại để
        bạn duyệt.
      </Text>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: enabled, disabled }}
        disabled={disabled}
        onPress={() => onEnabledChange(!enabled)}
        className="min-h-11 flex-row items-center gap-2"
      >
        <Ionicons
          name={enabled ? 'checkbox' : 'square-outline'}
          size={22}
          color={enabled ? '#C65A3A' : '#A49389'}
        />
        <Text className="flex-1 font-body text-sm text-fg">
          Gửi yêu cầu thiết kế 3D cho căn hộ này
        </Text>
      </Pressable>
      {enabled ? (
        <TextField
          label="Mô tả yêu cầu thiết kế"
          placeholder="Phong cách, màu sắc, bố trí nội thất mong muốn..."
          multiline
          numberOfLines={4}
          maxLength={DESIGN_BRIEF_MAX}
          editable={!disabled}
          value={brief}
          onChangeText={onBriefChange}
          hint={`${brief.length}/${DESIGN_BRIEF_MAX}`}
        />
      ) : null}
    </View>
  )
}
