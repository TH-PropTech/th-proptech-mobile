import { Text, View } from 'react-native'

interface ProgressBarProps {
  value: number
  label?: string
}

export function ProgressBar({
  value,
  label,
}: ProgressBarProps): React.ReactElement {
  const normalized = Math.max(0, Math.min(100, value))

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: normalized }}
      className="gap-2"
    >
      {label ? (
        <View className="flex-row justify-between">
          <Text className="font-medium text-xs text-muted">{label}</Text>
          <Text className="font-bold text-xs text-primary">{normalized}%</Text>
        </View>
      ) : null}
      <View className="h-2 overflow-hidden rounded-full bg-surface-muted">
        <View
          className="h-full rounded-full bg-primary"
          style={{ width: `${normalized}%` }}
        />
      </View>
    </View>
  )
}
