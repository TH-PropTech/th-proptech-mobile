import { View, type RefreshControlProps } from 'react-native'
import type { ReactNode } from 'react'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { cn } from '@/shared/lib/cn'
import { TopoPattern } from './topo-pattern'
import { KeyboardAwareScrollView } from './keyboard-aware-scroll-view'
import {
  FORM_TOOLBAR_SCROLL_OFFSET,
  FormKeyboardToolbar,
} from './form-keyboard-toolbar'

interface ScreenProps {
  children: ReactNode
  /** Sticky header rendered above the scroll area, inside SafeAreaView. */
  header?: ReactNode
  scroll?: boolean
  padded?: boolean
  className?: string
  /** Show the Prev / Next / Done bar above the keyboard (multi-field forms). */
  keyboardToolbar?: boolean
  contentClassName?: string
  /** Pull-to-refresh control for the scrolling variant (see `usePullRefresh`). */
  refreshControl?: React.ReactElement<RefreshControlProps>
  /** Minimum bottom padding inside ScrollView (e.g. 96 to clear floating controls). */
  bottomPadding?: number
}

export function Screen({
  children,
  header,
  scroll = true,
  padded = true,
  className,
  keyboardToolbar = false,
  contentClassName,
  refreshControl,
  bottomPadding,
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
        {keyboardToolbar ? <FormKeyboardToolbar /> : null}
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView
      className={cn('flex-1 bg-bg relative', className)}
      edges={['top']}
    >
      <TopoPattern />
      {header}
      <KeyboardAwareScrollView
        bottomOffset={keyboardToolbar ? FORM_TOOLBAR_SCROLL_OFFSET : 16}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        contentContainerStyle={{
          paddingBottom: Math.max(
            Math.max(insets.bottom, 16) + 24,
            bottomPadding ?? 0
          ),
        }}
        contentContainerClassName={cn(padded && 'px-5', contentClassName)}
      >
        {children}
      </KeyboardAwareScrollView>
      {keyboardToolbar ? <FormKeyboardToolbar /> : null}
    </SafeAreaView>
  )
}
