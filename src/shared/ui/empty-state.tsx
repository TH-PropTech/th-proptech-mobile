import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from './button'

interface EmptyStateProps {
  title: string
  message: string
  actionLabel?: string
  onAction?: () => void
}

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: EmptyStateProps): React.ReactElement {
  return (
    <View className="items-center rounded-2xl border border-dashed border-border bg-surface px-6 py-10">
      <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-primary-soft">
        <Ionicons name="home-outline" size={25} color="#C65A3A" />
      </View>
      <Text className="text-center font-display text-lg text-fg">{title}</Text>
      <Text className="mt-2 text-center font-body text-sm leading-5 text-muted">
        {message}
      </Text>
      {actionLabel && onAction ? (
        <Button className="mt-5" onPress={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </View>
  )
}
