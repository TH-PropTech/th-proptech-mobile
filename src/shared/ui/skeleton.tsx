import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing } from 'react-native'
import { cn } from '@/shared/lib/cn'

interface SkeletonProps {
  className?: string
}

/** Khối giữ chỗ khi đang tải: nhấp nháy nhẹ, đứng yên nếu máy bật giảm chuyển động. */
export function Skeleton({ className }: SkeletonProps): React.ReactElement {
  const [opacity] = useState(() => new Animated.Value(0.55))

  useEffect(() => {
    let animation: Animated.CompositeAnimation | null = null
    let cancelled = false
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reduceMotion => {
        if (cancelled || reduceMotion) return
        const ease = Easing.inOut(Easing.ease)
        animation = Animated.loop(
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 1,
              duration: 900,
              easing: ease,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0.55,
              duration: 900,
              easing: ease,
              useNativeDriver: true,
            }),
          ])
        )
        animation.start()
      })
    return (): void => {
      cancelled = true
      animation?.stop()
    }
  }, [opacity])

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ opacity }}
      className={cn('rounded-lg bg-surface-muted', className)}
    />
  )
}
