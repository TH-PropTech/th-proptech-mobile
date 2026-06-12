import { Text, TextInput, View } from 'react-native'
import type { TextInputProps } from 'react-native'
import { cn } from '@/shared/lib/cn'

interface TextFieldProps extends TextInputProps {
  label: string
  error?: string | undefined
  hint?: string | undefined
  containerClassName?: string | undefined
}

export function TextField({
  label,
  error,
  hint,
  containerClassName,
  multiline,
  ...inputProps
}: TextFieldProps): React.ReactElement {
  return (
    <View className={cn('gap-2', containerClassName)}>
      <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={hint}
        placeholderTextColor="#A49389"
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        className={cn(
          'min-h-12 rounded-xl border border-border bg-surface px-4 font-body text-sm text-fg',
          multiline && 'min-h-28 py-3',
          error && 'border-danger'
        )}
        {...inputProps}
      />
      {error ? (
        <Text
          accessibilityRole="alert"
          className="font-body text-xs text-danger"
        >
          {error}
        </Text>
      ) : hint ? (
        <Text className="font-body text-xs text-muted">{hint}</Text>
      ) : null}
    </View>
  )
}
