import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

interface TransactionCardProps {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  subtitle: string
  status: string
  onPress: () => void
}

export function TransactionCard({
  icon,
  title,
  subtitle,
  status,
  onPress,
}: TransactionCardProps): React.ReactElement {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4 active:bg-surface-muted"
    >
      <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary-soft">
        <Ionicons name={icon} size={21} color="#C65A3A" />
      </View>
      <View className="flex-1">
        <Text className="font-semibold text-sm text-fg">{title}</Text>
        <Text className="mt-1 font-body text-xs text-muted">{subtitle}</Text>
      </View>
      <View className="items-end gap-1">
        <Text className="font-bold text-[10px] uppercase text-primary">
          {status}
        </Text>
        <Ionicons name="chevron-forward" size={17} color="#A49389" />
      </View>
    </Pressable>
  )
}
