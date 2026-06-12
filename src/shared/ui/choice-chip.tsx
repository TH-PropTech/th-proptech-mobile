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
      style={selected ? { borderColor: '#C65A3A', backgroundColor: '#FCEBD4' } : undefined}
      className="min-h-11 justify-center rounded-full border px-4 border-border bg-surface"
    >
      <Text
        style={selected ? { color: '#C65A3A' } : { color: '#8E7A6E' }}
        className="font-semibold text-xs"
      >
        {label}
      </Text>
    </Pressable>
  )
}
