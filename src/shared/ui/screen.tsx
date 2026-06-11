import { ScrollView, View } from 'react-native'
import type { ReactNode } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { cn } from '@/shared/lib/cn'
import { TopoPattern } from './topo-pattern'

interface ScreenProps {
  children: ReactNode
  scroll?: boolean
  padded?: boolean
  className?: string
  contentClassName?: string
}

export function Screen({
  children,
  scroll = true,
  padded = true,
  className,
  contentClassName,
}: ScreenProps): React.ReactElement {
  if (!scroll) {
    return (
      <SafeAreaView className={cn('flex-1 bg-bg relative', className)} edges={['top']}>
        <TopoPattern />
        <View className={cn('flex-1', padded && 'px-5', contentClassName)}>
          {children}
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className={cn('flex-1 bg-bg relative', className)} edges={['top']}>
      <TopoPattern />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerClassName={cn(
          'pb-10',
          padded && 'px-5',
          contentClassName,
        )}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  )
}
