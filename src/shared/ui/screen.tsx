import { ScrollView, View } from 'react-native'
import type { ReactNode } from 'react'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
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
  const insets = useSafeAreaInsets()

  if (!scroll) {
    return (
      <SafeAreaView className={cn('flex-1 bg-bg relative', className)} edges={['top']}>
        <TopoPattern />
        <View 
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          className={cn('flex-1', padded && 'px-5', contentClassName)}
        >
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
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 16) + 24,
        }}
        contentContainerClassName={cn(
          padded && 'px-5',
          contentClassName,
        )}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  )
}
