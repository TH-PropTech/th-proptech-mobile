import * as React from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { cn } from '@/shared/lib/cn'

interface KycSelectFieldProps {
  /** Small caption above the field; omit when a parent already labels it. */
  label?: string
  /** Text of the current choice; empty shows the placeholder. */
  valueLabel: string
  placeholder: string
  disabled?: boolean
  error?: string | undefined
  /** Red border without a message (a parent shows the message for several fields). */
  invalid?: boolean
  onPress: () => void
}

/** A tappable box that shows the current choice and opens a picker. */
export function KycSelectField({
  label,
  valueLabel,
  placeholder,
  disabled = false,
  error,
  invalid = false,
  onPress,
}: KycSelectFieldProps): React.ReactElement {
  return (
    <View className="flex-1 gap-1">
      {label ? (
        <Text className="font-body text-[10px] text-muted">{label}</Text>
      ) : null}
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label ?? placeholder}
        accessibilityState={{ disabled }}
        className={cn(
          'min-h-11 flex-row items-center justify-between rounded-xl border px-3 bg-slate-50/50',
          error || invalid ? 'border-danger' : 'border-border',
          disabled && 'opacity-50'
        )}
      >
        <Text
          numberOfLines={1}
          className={cn(
            'flex-1 text-xs font-semibold',
            valueLabel ? 'text-fg' : 'text-muted'
          )}
        >
          {valueLabel || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={14} color="#8E7A6E" />
      </Pressable>
      {error ? (
        <Text
          accessibilityRole="alert"
          className="text-[11px] font-semibold text-danger"
        >
          {error}
        </Text>
      ) : null}
    </View>
  )
}
