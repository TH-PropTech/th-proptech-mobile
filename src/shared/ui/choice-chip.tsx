import { Pressable, Text } from 'react-native'

interface ChoiceChipProps {
  label: string
  selected: boolean
  onPress: () => void
  disabled?: boolean
  size?: 'md' | 'sm'
}

export function ChoiceChip({
  label,
  selected,
  onPress,
  disabled = false,
  size = 'md',
}: ChoiceChipProps): React.ReactElement {
  const isSmall = size === 'sm'

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      onPress={onPress}
      disabled={disabled}
      hitSlop={isSmall ? { top: 6, bottom: 6 } : undefined}
      style={[
        selected
          ? { borderColor: '#C65A3A', backgroundColor: '#FCEBD4' }
          : undefined,
        disabled ? { opacity: 0.4 } : undefined,
      ]}
      className={`${isSmall ? 'min-h-8 px-3' : 'min-h-11 px-4'} justify-center rounded-full border border-border bg-surface`}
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
