import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

interface ListRowProps {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  subtitle?: string
  value?: string
  onPress?: () => void
  danger?: boolean
}

export function ListRow({
  icon,
  title,
  subtitle,
  value,
  onPress,
  danger = false,
}: ListRowProps): React.ReactElement {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      className="min-h-16 flex-row items-center gap-3 border-b border-border/60 py-3 active:bg-surface-muted"
    >
      <View className="h-10 w-10 items-center justify-center rounded-xl bg-surface-muted">
        <Ionicons
          name={icon}
          size={19}
          color={danger ? '#D64545' : '#C65A3A'}
        />
      </View>
      <View className="flex-1">
        <Text
          className={
            danger
              ? 'font-semibold text-sm text-danger'
              : 'font-semibold text-sm text-fg'
          }
        >
          {title}
        </Text>
        {subtitle ? (
          <Text className="mt-1 font-body text-xs text-muted">{subtitle}</Text>
        ) : null}
      </View>
      {value ? (
        <Text className="font-medium text-xs text-muted">{value}</Text>
      ) : null}
      {onPress ? (
        <Ionicons name="chevron-forward" size={18} color="#A49389" />
      ) : null}
    </Pressable>
  )
}
