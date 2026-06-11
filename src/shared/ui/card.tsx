import { View } from 'react-native'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface CardProps {
  children: ReactNode
  className?: string
}

export function Card({ children, className }: CardProps): React.ReactElement {
  return (
    <View
      className={cn(
        'rounded-2xl border border-border bg-surface p-4',
        className,
      )}
    >
      {children}
    </View>
  )
}
