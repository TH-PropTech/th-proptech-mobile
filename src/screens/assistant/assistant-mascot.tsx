import React, { useEffect, useId, useMemo, useRef } from 'react'
import { AccessibilityInfo, Animated, Easing } from 'react-native'
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg'

interface AssistantMascotProps {
  /** Rendered height in px; width follows the aspect ratio. */
  size?: number
  /** Gentle idle float. Skipped when the OS asks for reduced motion. */
  isAnimated?: boolean
  /** Crop to the head only, for chat avatars. */
  headOnly?: boolean
}

const FULL_VIEWBOX = { w: 120, h: 150 }
const HEAD_VIEWBOX = { w: 100, h: 104 }

/** Same mascot as the web assistant panel, so both clients read as one product. */
export function AssistantMascot({
  size = 48,
  isAnimated = false,
  headOnly = false,
}: AssistantMascotProps): React.ReactElement {
  const rawId = useId()
  const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, '_'), [rawId])
  const bodyId = `body_${uid}`
  const roofId = `roof_${uid}`
  const screenId = `screen_${uid}`
  const eyeId = `eye_${uid}`
  const earId = `ear_${uid}`

  const float = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (!isAnimated) return
    let loop: Animated.CompositeAnimation | undefined
    let active = true
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!active || reduced) return
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(float, {
            toValue: -3,
            duration: 1200,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(float, {
            toValue: 0,
            duration: 1200,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      )
      loop.start()
    })
    return () => {
      active = false
      loop?.stop()
    }
  }, [isAnimated, float])

  const box = headOnly ? HEAD_VIEWBOX : FULL_VIEWBOX
  const viewBox = headOnly ? '10 0 100 104' : '0 0 120 150'

  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Trợ lý ảo TH-PropTech"
      style={{ transform: [{ translateY: float }] }}
    >
      <Svg
        viewBox={viewBox}
        width={(size * box.w) / box.h}
        height={size}
        fill="none"
      >
        <Defs>
          <LinearGradient id={bodyId} x1="20" y1="20" x2="100" y2="110">
            <Stop offset="0" stopColor="#FFE6DA" />
            <Stop offset="0.5" stopColor="#F9CDB9" />
            <Stop offset="1" stopColor="#EFA98F" />
          </LinearGradient>
          <LinearGradient id={roofId} x1="30" y1="10" x2="90" y2="45">
            <Stop offset="0" stopColor="#E28766" />
            <Stop offset="0.5" stopColor="#C65A3A" />
            <Stop offset="1" stopColor="#A04024" />
          </LinearGradient>
          <LinearGradient id={screenId} x1="30" y1="40" x2="90" y2="85">
            <Stop offset="0" stopColor="#1E293B" />
            <Stop offset="1" stopColor="#0F172A" />
          </LinearGradient>
          <LinearGradient id={eyeId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#38BDF8" />
            <Stop offset="1" stopColor="#0284C7" />
          </LinearGradient>
          <LinearGradient id={earId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#E28766" />
            <Stop offset="1" stopColor="#8C2D13" />
          </LinearGradient>
        </Defs>

        {!headOnly && (
          <G>
            <Rect
              x="46"
              y="118"
              width="9"
              height="20"
              rx="4.5"
              fill="#A04024"
            />
            <Rect
              x="65"
              y="118"
              width="9"
              height="20"
              rx="4.5"
              fill="#A04024"
            />
            <Ellipse cx="48" cy="140" rx="9" ry="5" fill="#C65A3A" />
            <Ellipse cx="72" cy="140" rx="9" ry="5" fill="#C65A3A" />
            <Path
              d="M44 106 Q30 110 26 126"
              stroke="#E28766"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <Circle
              cx="26"
              cy="128"
              r="5"
              fill="#FFE6DA"
              stroke="#E28766"
              strokeWidth="2"
            />
            <Rect
              x="42"
              y="94"
              width="36"
              height="30"
              rx="13"
              fill={`url(#${roofId})`}
            />
            <Path d="M60 103 L65 109 L60 115 L55 109 Z" fill="#FFFFFF" />
            <Path
              d="M76 106 Q92 104 96 88"
              stroke="#E28766"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <Circle
              cx="96"
              cy="85"
              r="5"
              fill="#FFE6DA"
              stroke="#E28766"
              strokeWidth="2"
            />
          </G>
        )}

        <Line
          x1="60"
          y1="22"
          x2="60"
          y2="10"
          stroke="#C65A3A"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <Circle cx="60" cy="8" r="4" fill="#C65A3A" />
        <Circle cx="60" cy="8" r="2" fill="#FFFFFF" />

        <Rect
          x="14"
          y="52"
          width="10"
          height="24"
          rx="5"
          fill={`url(#${earId})`}
        />
        <Rect
          x="96"
          y="52"
          width="10"
          height="24"
          rx="5"
          fill={`url(#${earId})`}
        />

        <Rect
          x="22"
          y="22"
          width="76"
          height="76"
          rx="26"
          fill={`url(#${bodyId})`}
          stroke="#C65A3A"
          strokeWidth="2.5"
        />
        <Path
          d="M 28 32 Q 60 14 92 32 L 92 38 Q 60 22 28 38 Z"
          fill={`url(#${roofId})`}
        />
        <Path
          d="M 60 16 L 85 32 L 35 32 Z"
          fill={`url(#${roofId})`}
          opacity="0.4"
        />
        <Rect
          x="32"
          y="42"
          width="56"
          height="42"
          rx="16"
          fill={`url(#${screenId})`}
          stroke="#C65A3A"
          strokeWidth="1.5"
        />
        <Path
          d="M 36 46 Q 60 44 80 48 C 76 54 44 54 36 46 Z"
          fill="#FFFFFF"
          opacity="0.15"
        />

        <Ellipse cx="48" cy="62" rx="5.5" ry="7.5" fill={`url(#${eyeId})`} />
        <Circle cx="46.5" cy="59.5" r="2.5" fill="#FFFFFF" />
        <Circle cx="50" cy="64.5" r="1" fill="#FFFFFF" />
        <Ellipse cx="72" cy="62" rx="5.5" ry="7.5" fill={`url(#${eyeId})`} />
        <Circle cx="70.5" cy="59.5" r="2.5" fill="#FFFFFF" />
        <Circle cx="74" cy="64.5" r="1" fill="#FFFFFF" />

        <Circle cx="42" cy="71" r="3.5" fill="#E28766" opacity="0.6" />
        <Circle cx="78" cy="71" r="3.5" fill="#E28766" opacity="0.6" />
        <Path
          d="M 54 71 Q 60 76 66 71"
          stroke="#38BDF8"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </Svg>
    </Animated.View>
  )
}
