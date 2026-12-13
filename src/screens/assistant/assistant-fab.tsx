import React from 'react'
import { Pressable, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

import { themeColors } from '@/shared/config/theme'

/** Khoảng trống đáy tối thiểu (dp) để nội dung cuộn không bị nút Trợ lý AI che. */
export const ASSISTANT_FAB_CLEARANCE = 72

interface AssistantFabProps {
  /** Distance from the bottom edge of the screen to the bottom of the trigger. */
  bottom: number
  onPress: () => void
}

/** Floating assistant trigger: compact "Trợ lý AI" pill that avoids covering content. */
export function AssistantFab({
  bottom,
  onPress,
}: AssistantFabProps): React.ReactElement {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Mở Trợ lý ảo TH-PropTech, hỗ trợ khách hàng"
      hitSlop={8}
      className="absolute right-3 z-50 flex-row items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-2 shadow-sm active:opacity-80"
      style={{ bottom }}
    >
      <Ionicons
        name="chatbubble-ellipses-outline"
        size={16}
        color={themeColors.primary}
      />
      <Text className="font-heading text-xs font-semibold text-fg">
        Trợ lý AI
      </Text>
    </Pressable>
  )
}
