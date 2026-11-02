import React, { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, Text, View } from 'react-native'

import { AssistantMascot } from './assistant-mascot'

interface AssistantFabProps {
  /** Distance from the bottom edge of the screen to the bottom of the mascot. */
  bottom: number
  onPress: () => void
}

const MASCOT_SIZE = 68
const BUBBLE_DELAY_MS = 1500
const BUBBLE_VISIBLE_MS = 7000
const BUBBLE_TEXT = 'Cần mình hỗ trợ tìm nhà không?'

// Shown once per app launch: a bubble on every tab switch would nag.
let bubbleShown = false

/** Floating assistant: mascot plus a speech bubble that says what it is for. */
export function AssistantFab({
  bottom,
  onPress,
}: AssistantFabProps): React.ReactElement {
  const [showBubble, setShowBubble] = useState(false)
  const opacity = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (bubbleShown) return
    let hideTimer: ReturnType<typeof setTimeout> | undefined
    const showTimer = setTimeout(() => {
      bubbleShown = true
      setShowBubble(true)
      Animated.timing(opacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start()
      hideTimer = setTimeout(() => {
        Animated.timing(opacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }).start(() => setShowBubble(false))
      }, BUBBLE_VISIBLE_MS)
    }, BUBBLE_DELAY_MS)
    return () => {
      clearTimeout(showTimer)
      if (hideTimer) clearTimeout(hideTimer)
    }
  }, [opacity])

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Mở Trợ lý ảo TH-PropTech, hỗ trợ khách hàng"
      hitSlop={8}
      className="absolute right-4 items-end z-50 active:opacity-80"
      style={{ bottom }}
    >
      {showBubble ? (
        <Animated.View
          style={{ opacity }}
          className="mb-1 items-end"
          pointerEvents="none"
        >
          <View
            className="bg-surface border border-border rounded-2xl px-3 py-2"
            style={{ maxWidth: 190 }}
          >
            <Text className="font-body text-xs leading-4 text-fg">
              {BUBBLE_TEXT}
            </Text>
          </View>
          {/* Tail pointing down at the mascot */}
          <View
            className="bg-surface border-r border-b border-border mr-8"
            style={{
              width: 10,
              height: 10,
              marginTop: -5,
              transform: [{ rotate: '45deg' }],
            }}
          />
        </Animated.View>
      ) : null}
      <AssistantMascot size={MASCOT_SIZE} isAnimated />
    </Pressable>
  )
}
