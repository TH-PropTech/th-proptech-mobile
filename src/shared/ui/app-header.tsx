import { Image, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'

interface AppHeaderProps {
  title?: string
  subtitle?: string
  showBack?: boolean
  showNotifications?: boolean
  notificationCount?: number
  showLogo?: boolean
  onBack?: () => void
  showInfo?: boolean
  onInfoPress?: () => void
}

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  showNotifications = false,
  notificationCount = 0,
  showLogo = false,
  onBack,
  showInfo = false,
  onInfoPress,
}: AppHeaderProps): React.ReactElement {
  return (
    <View className="min-h-16 flex-row items-center justify-between py-3">
      <View className="flex-1 flex-row items-center gap-3">
        {showBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            hitSlop={8}
            onPress={onBack || (() => router.back())}
            className="h-11 w-11 items-center justify-center rounded-full border border-border bg-surface active:bg-surface-muted"
          >
            <Ionicons name="arrow-back" size={20} color="#2B211E" />
          </Pressable>
        ) : null}
        {showLogo ? (
          <Image
            source={require('../../../public/logo.png')}
            className="h-8 w-8"
            resizeMode="contain"
          />
        ) : null}
        <View className="flex-1">
          {title ? (
            <Text numberOfLines={1} className="font-display text-xl text-fg">
              {title}
            </Text>
          ) : null}
          {subtitle ? (
            <Text
              numberOfLines={1}
              className="mt-0.5 font-body text-xs text-muted"
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      <View className="flex-row items-center gap-2">
        {showInfo ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quy định thu phí"
            onPress={onInfoPress}
            className="h-11 w-11 items-center justify-center rounded-full border border-border bg-surface active:bg-surface-muted"
          >
            <Ionicons
              name="information-circle-outline"
              size={21}
              color="#2B211E"
            />
          </Pressable>
        ) : null}
        {showNotifications ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Thông báo, ${notificationCount} chưa đọc`}
            onPress={() => router.push('/notifications' as Href)}
            className="relative h-11 w-11 items-center justify-center rounded-full border border-border bg-surface active:bg-surface-muted"
          >
            <Ionicons name="notifications-outline" size={21} color="#2B211E" />
            {notificationCount > 0 ? (
              <View className="absolute right-1.5 top-1.5 min-w-4 items-center rounded-full bg-primary px-1 py-0.5">
                <Text className="font-bold text-[9px] text-white">
                  {notificationCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        ) : null}
      </View>
    </View>
  )
}
