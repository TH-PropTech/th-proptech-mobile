import { Pressable, Text } from 'react-native'

interface ChoiceChipProps {
  label: string
  selected: boolean
  onPress: () => void
  disabled?: boolean
}

export function ChoiceChip({
  label,
  selected,
  onPress,
  disabled = false,
}: ChoiceChipProps): React.ReactElement {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      onPress={onPress}
      disabled={disabled}
      style={[
        selected
          ? { borderColor: '#C65A3A', backgroundColor: '#FCEBD4' }
          : undefined,
        disabled ? { opacity: 0.4 } : undefined,
      ]}
      className="min-h-11 justify-center rounded-full border px-4 border-border bg-surface"
    >
      <Text
        style={[
          selected ? { color: '#C65A3A' } : { color: '#8E7A6E' },
          disabled ? { textDecorationLine: 'line-through' } : undefined,
        ]}
        className="font-semibold text-xs"
      >
        {label}
      </Text>
    </Pressable>
  )
}
