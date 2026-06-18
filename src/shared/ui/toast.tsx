import React, { useEffect } from 'react'
import { Text, View, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useApp } from '@/hooks/use-app'
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated'

export function Toast(): React.ReactElement | null {
  const { toast, hideToast } = useApp()

  useEffect(() => {
    if (toast.visible) {
      const timer = setTimeout((): void => {
        hideToast()
      }, 3000)
      return (): void => {
        clearTimeout(timer)
      }
    }
  }, [toast.visible, hideToast])

  if (!toast.visible) return null

  const isSuccess = toast.type === 'success'

  return (
    <Animated.View
      entering={FadeInUp.duration(300)}
      exiting={FadeOutUp.duration(300)}
      className="absolute top-16 left-5 right-5 z-[9999] flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-lg"
    >
      <View
        className={`h-8 w-8 items-center justify-center rounded-full ${
          isSuccess ? 'bg-success-soft' : 'bg-info-soft'
        }`}
      >
        <Ionicons
          name={isSuccess ? 'checkmark-circle' : 'information-circle'}
          size={18}
          color={isSuccess ? '#6B8E4E' : '#7A6A61'}
        />
      </View>
      <View className="flex-1">
        <Text className="font-display font-bold text-xs text-fg">
          {isSuccess ? 'Thành công' : 'Thông báo'}
        </Text>
        <Text className="font-body text-[11px] text-muted mt-0.5">
          {toast.message}
        </Text>
      </View>
      <Pressable
        onPress={hideToast}
        className="h-6 w-6 items-center justify-center rounded-full active:bg-surface-muted"
      >
        <Ionicons name="close" size={16} color="#7A6A61" />
      </Pressable>
    </Animated.View>
  )
}
