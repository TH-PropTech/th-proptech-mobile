import type { ReactNode } from 'react'
import { View } from 'react-native'
import {
  KeyboardStickyView,
  useReanimatedKeyboardAnimation,
} from 'react-native-keyboard-controller'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'

interface KeyboardComposerProps {
  children: ReactNode
  className?: string
  /** Space under the content while the keyboard is closed (home indicator, nav bar). */
  closedPadding?: number
  /** Height of whatever sits under the screen (e.g. tab bar) that the keyboard covers. */
  coveredHeight?: number
}

/** Chat composer glued to the keyboard top; its bottom padding fades out as the keyboard opens. */
export function KeyboardComposer({
  children,
  className,
  closedPadding = 0,
  coveredHeight = 0,
}: KeyboardComposerProps): React.ReactElement {
  const { progress } = useReanimatedKeyboardAnimation()
  const padStyle = useAnimatedStyle(() => ({
    paddingBottom: closedPadding * (1 - progress.value),
  }))
  return (
    <KeyboardStickyView offset={{ closed: 0, opened: coveredHeight }}>
      <View className={className ?? ''}>
        <Animated.View style={padStyle}>{children}</Animated.View>
      </View>
    </KeyboardStickyView>
  )
}

/** Grows with the keyboard so the newest message (list header of an inverted list) stays above the composer. */
export function KeyboardListSpacer({
  coveredHeight = 0,
}: {
  coveredHeight?: number
}): React.ReactElement {
  const { height } = useReanimatedKeyboardAnimation()
  const style = useAnimatedStyle(() => ({
    height: Math.max(-height.value - coveredHeight, 0),
  }))
  return <Animated.View style={style} />
}
