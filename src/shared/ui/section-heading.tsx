import { Pressable, Text, View } from 'react-native'

interface SectionHeadingProps {
  eyebrow?: string
  title: string
  actionLabel?: string
  onAction?: () => void
}

export function SectionHeading({
  eyebrow,
  title,
  actionLabel,
  onAction,
}: SectionHeadingProps): React.ReactElement {
  return (
    <View className="flex-row items-end justify-between gap-4">
      <View className="flex-1">
        {eyebrow ? (
          <Text className="mb-1 font-bold text-[10px] uppercase tracking-[2px] text-primary">
            {eyebrow}
          </Text>
        ) : null}
        <Text className="font-display text-2xl leading-7 text-fg">{title}</Text>
      </View>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={8}
          className="min-h-11 justify-center"
        >
          <Text className="font-semibold text-xs text-primary">
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}
