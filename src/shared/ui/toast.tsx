import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Text, View, Pressable, Animated } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useApp } from '@/hooks/use-app'
import { themeColors } from '@/shared/config/theme'

export function Toast(): React.ReactElement | null {
  const { toast, hideToast } = useApp()
  const [localVisible, setLocalVisible] = useState(false)
  const [localMessage, setLocalMessage] = useState('')
  const [localType, setLocalType] = useState<'success' | 'info' | 'error'>(
    'info'
  )

  const fadeAnim = useRef(new Animated.Value(0)).current
  const translateY = useRef(new Animated.Value(-20)).current

  const handleDismiss = useCallback((): void => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: -20,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setLocalVisible(false)
      hideToast()
    })
  }, [fadeAnim, hideToast, translateY])

  useEffect(() => {
    if (toast.visible) {
      setLocalVisible(true)
      setLocalMessage(toast.message)
      setLocalType(toast.type)

      // Reset values
      fadeAnim.setValue(0)
      translateY.setValue(-20)

      // Animate In
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
      ]).start()

      const timer = setTimeout((): void => {
        handleDismiss()
      }, 3000)

      return (): void => {
        clearTimeout(timer)
      }
    }
  }, [
    fadeAnim,
    handleDismiss,
    toast.message,
    toast.type,
    toast.visible,
    translateY,
  ])

  if (!localVisible) return null

  const isSuccess = localType === 'success'
  const isError = localType === 'error'

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY }],
      }}
      className="absolute top-16 left-5 right-5 z-[9999] flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-lg"
    >
      <View
        className={`h-8 w-8 items-center justify-center rounded-full ${
          isSuccess
            ? 'bg-success-soft'
            : isError
              ? 'bg-error-soft'
              : 'bg-info-soft'
        }`}
      >
        <Ionicons
          name={
            isSuccess
              ? 'checkmark-circle'
              : isError
                ? 'alert-circle'
                : 'information-circle'
          }
          size={18}
          color={
            isSuccess
              ? themeColors.success
              : isError
                ? themeColors.danger
                : themeColors.muted
          }
        />
      </View>
      <View className="flex-1">
        <Text className="font-display font-bold text-xs text-fg">
          {isSuccess ? 'Thành công' : isError ? 'Lỗi' : 'Thông báo'}
        </Text>
        <Text className="font-body text-[11px] text-muted mt-0.5">
          {localMessage}
        </Text>
      </View>
      <Pressable
        onPress={handleDismiss}
        className="h-6 w-6 items-center justify-center rounded-full active:bg-surface-muted"
      >
        <Ionicons name="close" size={16} color={themeColors.muted} />
      </Pressable>
    </Animated.View>
  )
}
