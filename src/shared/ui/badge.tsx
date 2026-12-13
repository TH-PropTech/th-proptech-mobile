import { Text, View } from 'react-native'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

type BadgeVariant = 'primary' | 'success' | 'warning' | 'muted' | 'danger'

interface BadgeProps {
  children: ReactNode
  variant?: BadgeVariant
  className?: string
}

const badgeClasses: Record<BadgeVariant, string> = {
  primary: 'border-primary/20 bg-primary-soft',
  success: 'border-success/20 bg-success-soft',
  warning: 'border-warning/20 bg-warning-soft',
  muted: 'border-border bg-surface-muted',
  danger: 'border-danger/20 bg-danger-soft',
}

const textClasses: Record<BadgeVariant, string> = {
  primary: 'text-primary',
  success: 'text-success-strong',
  warning: 'text-warning-strong',
  muted: 'text-muted',
  danger: 'text-danger-strong',
}

export function Badge({
  children,
  variant = 'muted',
  className,
}: BadgeProps): React.ReactElement {
  return (
    <View
      className={cn(
        'self-start rounded-full border px-2.5 py-1',
        badgeClasses[variant],
        className
      )}
    >
      <Text
        className={cn(
          'font-bold text-[10px] uppercase tracking-wider',
          textClasses[variant]
        )}
      >
        {children}
      </Text>
    </View>
  )
}
