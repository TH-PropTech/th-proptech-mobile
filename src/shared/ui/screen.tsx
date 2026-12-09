import { ScrollView, View, type RefreshControlProps } from 'react-native'
import type { ReactNode } from 'react'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { cn } from '@/shared/lib/cn'
import { TopoPattern } from './topo-pattern'
import { KeyboardSafeView } from './keyboard-safe-view'

interface ScreenProps {
  children: ReactNode
  scroll?: boolean
  padded?: boolean
  className?: string
  contentClassName?: string
  /** Pull-to-refresh control for the scrolling variant (see `usePullRefresh`). */
  refreshControl?: React.ReactElement<RefreshControlProps>
}

export function Screen({
  children,
  scroll = true,
  padded = true,
  className,
  contentClassName,
  refreshControl,
}: ScreenProps): React.ReactElement {
  const insets = useSafeAreaInsets()

  if (!scroll) {
    return (
      <SafeAreaView
        className={cn('flex-1 bg-bg relative', className)}
        edges={['top']}
      >
        <TopoPattern />
        <View className={cn('flex-1', padded && 'px-5', contentClassName)}>
          {children}
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView
      className={cn('flex-1 bg-bg relative', className)}
      edges={['top']}
    >
      <TopoPattern />
      <KeyboardSafeView className="flex-1">
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
          contentContainerStyle={{
            paddingBottom: Math.max(insets.bottom, 16) + 24,
          }}
          contentContainerClassName={cn(padded && 'px-5', contentClassName)}
        >
          {children}
        </ScrollView>
      </KeyboardSafeView>
    </SafeAreaView>
  )
}
