import { Pressable, Text } from 'react-native'
import { cn } from '@/shared/lib/cn'

interface ChoiceChipProps {
  label: string
  selected: boolean
  onPress: () => void
}

export function ChoiceChip({
  label,
  selected,
  onPress,
}: ChoiceChipProps): React.ReactElement {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn(
        'min-h-11 justify-center rounded-full border px-4',
        selected
          ? 'border-primary bg-primary-soft'
          : 'border-border bg-surface active:bg-surface-muted',
      )}
    >
      <Text
        className={cn(
          'font-semibold text-xs',
          selected ? 'text-primary' : 'text-muted',
        )}
      >
        {label}
      </Text>
    </Pressable>
  )
}
