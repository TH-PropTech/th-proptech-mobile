import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
type ButtonSize = 'md' | 'lg'

interface ButtonProps {
  children: ReactNode
  onPress?: () => void
  variant?: ButtonVariant
  size?: ButtonSize
  disabled?: boolean
  loading?: boolean
  className?: string
  icon?: ReactNode
  accessibilityLabel?: string
}

const containerClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary active:bg-primary-pressed',
  secondary: 'border border-border bg-surface active:bg-surface-muted',
  ghost: 'bg-transparent active:bg-primary-soft',
  danger: 'bg-danger active:opacity-80',
}

const textClasses: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-fg',
  ghost: 'text-primary',
  danger: 'text-white',
}

export function Button({
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  className,
  icon,
  accessibilityLabel,
}: ButtonProps): React.ReactElement {
  const inactive = disabled || loading

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      className={cn(
        'min-h-11 flex-row items-center justify-center gap-2 rounded-xl px-4',
        size === 'lg' && 'min-h-14 rounded-2xl px-5',
        containerClasses[variant],
        inactive && 'opacity-50',
        className,
      )}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'secondary' ? '#2B211E' : '#FFFDF9'}
        />
      ) : (
        <>
          {icon ? <View>{icon}</View> : null}
          <Text
            className={cn(
              'font-semibold text-sm',
              size === 'lg' && 'text-base',
              textClasses[variant],
            )}
          >
            {children}
          </Text>
        </>
      )}
    </Pressable>
  )
}
