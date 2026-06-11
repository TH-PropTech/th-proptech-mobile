import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { cn } from '@/shared/lib/cn'

type NoticeVariant = 'info' | 'success' | 'warning' | 'danger'

interface NoticeProps {
  title: string
  message?: string
  variant?: NoticeVariant
}

const styles: Record<NoticeVariant, { box: string; color: string }> = {
  info: { box: 'border-border bg-surface-muted', color: '#7A6A61' },
  success: { box: 'border-success/20 bg-success-soft', color: '#6B8E4E' },
  warning: { box: 'border-warning/20 bg-warning-soft', color: '#E9A23B' },
  danger: { box: 'border-danger/20 bg-danger-soft', color: '#D64545' },
}

export function Notice({
  title,
  message,
  variant = 'info',
}: NoticeProps): React.ReactElement {
  const style = styles[variant]

  return (
    <View
      accessibilityRole="alert"
      className={cn('flex-row gap-3 rounded-2xl border p-4', style.box)}
    >
      <Ionicons name="information-circle" size={21} color={style.color} />
      <View className="flex-1">
        <Text className="font-semibold text-sm text-fg">{title}</Text>
        {message ? (
          <Text className="mt-1 font-body text-xs leading-5 text-muted">
            {message}
          </Text>
        ) : null}
      </View>
    </View>
  )
}
