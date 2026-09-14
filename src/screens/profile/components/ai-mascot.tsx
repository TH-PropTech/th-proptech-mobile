import React, { useEffect, useRef, useState } from 'react'
import {
  Animated,
  Easing,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native'
import Svg, {
  Ellipse,
  Line,
  Rect,
  Circle,
  Path,
  G,
  Text as SvgText,
} from 'react-native-svg'

type ArmState = 'idle' | 'greeting' | 'pointing' | 'thinking' | 'celebrating'
type Emotion = 'neutral' | 'confused' | 'excited' | 'sleepy'
type MouthShape = 'line' | 'smile' | 'open-o' | 'worried'

export interface AiMascotProps {
  isHappy?: boolean
  armState?: ArmState
  pointDirection?: 'left' | 'right'
  isProgressAura?: boolean
  emotion?: Emotion
  mouthShape?: MouthShape
  scrollProgress?: number // 0–100, thanh tiến trình đọc trên thân robot
  pendingNotifications?: number // Badge thông báo trên anten
  onClick?: () => void
  style?: StyleProp<ViewStyle>
}

const AnimatedG = Animated.createAnimatedComponent(G)

// Design Tokens (Colors matching DESIGN.md)
const COLORS = {
  primary: '#C65A3A',
  surface: '#FFFDF9',
  border: '#EAE3DB',
  danger: '#D9534F',
  warning: '#F0AD4E',
}

export function AiMascot({
  isHappy = false,
  armState = 'idle',
  pointDirection = 'left',
  isProgressAura = false,
  emotion = 'neutral',
  mouthShape = 'line',
  scrollProgress = 0,
  pendingNotifications = 0,
  onClick,
  style,
}: AiMascotProps): React.ReactElement {
  const [isBlinking, setIsBlinking] = useState(false)

  // Animated values
  const floatAnim = useRef(new Animated.Value(0)).current
  const rightArmAnim = useRef(new Animated.Value(0)).current // Waving animation value
  const leftArmAnim = useRef(new Animated.Value(0)).current

  // Float animation loop
  useEffect(() => {
    const floatSequence = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -4,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    )
    floatSequence.start()
    return () => floatSequence.stop()
  }, [floatAnim])

  // Auto blinking loop
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setIsBlinking(true)
      setTimeout(() => setIsBlinking(false), 150)
    }, 4500)

    return () => clearInterval(blinkInterval)
  }, [])

  // Arm states animations
  useEffect(() => {
    // Stop any running animations on arm values
    rightArmAnim.stopAnimation()
    leftArmAnim.stopAnimation()

    if (armState === 'greeting') {
      // Wave right arm
      const waveAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(rightArmAnim, {
            toValue: -90, // Wave up angle
            duration: 350,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(rightArmAnim, {
            toValue: -60, // Wave down angle
            duration: 350,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      )
      waveAnimation.start()
      leftArmAnim.setValue(0)
      return () => waveAnimation.stop()
    } else if (armState === 'pointing') {
      if (pointDirection === 'left') {
        Animated.timing(leftArmAnim, {
          toValue: -60,
          duration: 300,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }).start()
        rightArmAnim.setValue(0)
      } else {
        Animated.timing(rightArmAnim, {
          toValue: -60,
          duration: 300,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }).start()
        leftArmAnim.setValue(0)
      }
    } else if (armState === 'thinking') {
      Animated.timing(rightArmAnim, {
        toValue: -130, // Hand to chin/head
        duration: 400,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start()
      leftArmAnim.setValue(0)
    } else if (armState === 'celebrating') {
      Animated.parallel([
        Animated.timing(leftArmAnim, {
          toValue: -120,
          duration: 350,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(rightArmAnim, {
          toValue: -120,
          duration: 350,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start()
    } else {
      // Idle
      Animated.parallel([
        Animated.timing(leftArmAnim, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(rightArmAnim, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
      ]).start()
    }
  }, [armState, pointDirection, leftArmAnim, rightArmAnim])

  // Render Mouth
  const renderMouth = () => {
    switch (mouthShape) {
      case 'smile':
        return (
          <Path
            d="M 16 24 Q 20 28 24 24"
            stroke={COLORS.primary}
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
        )
      case 'open-o':
        return <Ellipse cx="20" cy="25" rx="2.5" ry="2" fill={COLORS.primary} />
      case 'worried':
        return (
          <Path
            d="M 17 25 Q 20 23 23 25"
            stroke={COLORS.primary}
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        )
      default:
        return (
          <Line
            x1="18.5"
            y1="24.5"
            x2="21.5"
            y2="24.5"
            stroke={COLORS.primary}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )
    }
  }

  // Render Eyes
  const renderEye = (side: 'left' | 'right') => {
    const cx = side === 'left' ? 13 : 27

    if (isHappy || emotion === 'excited') {
      return (
        <Path
          d={side === 'left' ? 'M 8 18 Q 13 11 18 18' : 'M 22 18 Q 27 11 32 18'}
          fill="none"
          stroke={COLORS.primary}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      )
    }

    if (emotion === 'sleepy') {
      return (
        <G>
          <Circle
            cx={cx}
            cy="18"
            r="7.5"
            fill="white"
            stroke={COLORS.primary}
            strokeWidth="2.5"
          />
          <Rect
            x={cx - 8}
            y="10"
            width="16"
            height="10"
            fill={COLORS.surface}
          />
          <Line
            x1={cx - 6}
            y1="18"
            x2={cx + 6}
            y2="18"
            stroke={COLORS.primary}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <Circle cx={cx} cy="19" r="3" fill={COLORS.primary} />
        </G>
      )
    }

    if (emotion === 'confused') {
      const radius = side === 'left' ? 5.5 : 7.5
      return (
        <G>
          <Circle
            cx={cx}
            cy="18"
            r={radius}
            fill="white"
            stroke={COLORS.primary}
            strokeWidth="2.5"
          />
          <Circle
            cx={cx}
            cy="18"
            r={radius === 5.5 ? 3.2 : 4.8}
            fill={COLORS.primary}
          />
          <Circle cx={cx - 1.5} cy="16" r="1" fill="white" />
        </G>
      )
    }

    if (isBlinking) {
      return (
        <Line
          x1={cx - 6}
          y1="18"
          x2={cx + 6}
          y2="18"
          stroke={COLORS.primary}
          strokeWidth="3"
          strokeLinecap="round"
        />
      )
    }

    // Default neutral eyes
    return (
      <G>
        <Circle
          cx={cx}
          cy="18"
          r="7.5"
          fill="white"
          stroke={COLORS.primary}
          strokeWidth="2.5"
        />
        <Circle cx={cx} cy="18" r="4.8" fill={COLORS.primary} />
        <Circle cx={cx - 2} cy="16" r="1.5" fill="white" />
      </G>
    )
  }

  const faceTransform =
    armState === 'pointing'
      ? pointDirection === 'left'
        ? '-15deg'
        : '15deg'
      : '0deg'

  const progressHeight = Math.max(0, Math.min(16, (scrollProgress / 100) * 16))

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY: floatAnim }],
        },
        style,
      ]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 40 44" fill="none">
        {/* Connection to Head */}
        <Line
          x1="20"
          y1="5"
          x2="20"
          y2="9.5"
          stroke={COLORS.primary}
          strokeWidth="1.5"
        />

        {/* Head and Face Group */}
        <G originX={20} originY={20} transform={`rotate(${faceTransform})`}>
          {/* Head Shell */}
          <Rect
            x="4.5"
            y="9"
            width="31"
            height="23"
            rx="10.5"
            fill={COLORS.surface}
            stroke={COLORS.primary}
            strokeWidth="3"
          />

          {/* Ears */}
          <Rect
            x="1.5"
            y="17"
            width="3"
            height="7"
            rx="1.5"
            fill={COLORS.primary}
          />
          <Rect
            x="35.5"
            y="17"
            width="3"
            height="7"
            rx="1.5"
            fill={COLORS.primary}
          />

          {/* Eyes & Mouth */}
          {renderEye('left')}
          {renderEye('right')}
          {renderMouth()}

          {/* Blush Cheeks */}
          <Circle
            cx="8"
            cy="21.5"
            r="1.5"
            fill={COLORS.primary}
            fillOpacity={0.25}
          />
          <Circle
            cx="32"
            cy="21.5"
            r="1.5"
            fill={COLORS.primary}
            fillOpacity={0.25}
          />
        </G>

        {/* Scroll Progress Bar (on body or left side) */}
        {scrollProgress > 0 && (
          <G>
            <Rect
              x="3"
              y="16"
              width="2"
              height="16"
              rx="1"
              fill={COLORS.border}
              opacity={0.3}
            />
            <Rect
              x="3"
              y="16"
              width="2"
              rx="1"
              fill={COLORS.primary}
              height={progressHeight}
            />
          </G>
        )}

        {/* Left Arm Group */}
        <AnimatedG originX={6} originY={28} rotation={leftArmAnim}>
          <Circle cx="6" cy="28" r="2" fill={COLORS.primary} />
          <Path
            d="M 6 28 Q 2 32 4 36"
            fill="none"
            stroke={COLORS.primary}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <Path
            d="M 3 36 C 2 36 2 38 4 38 M 5 36 C 6 36 6 38 4 38"
            fill="none"
            stroke={COLORS.primary}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </AnimatedG>

        {/* Right Arm Group */}
        <AnimatedG originX={34} originY={28} rotation={rightArmAnim}>
          <Circle cx="34" cy="28" r="2" fill={COLORS.primary} />
          <Path
            d="M 34 28 Q 38 32 36 36"
            fill="none"
            stroke={COLORS.primary}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <Path
            d="M 37 36 C 38 36 38 38 36 38 M 35 36 C 34 36 34 38 36 38"
            fill="none"
            stroke={COLORS.primary}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </AnimatedG>

        {/* Antenna Notification Badge */}
        {pendingNotifications > 0 && (
          <G>
            <Circle cx="26" cy="3" r="4" fill={COLORS.danger} />
            <SvgText
              x="26"
              y="4.5"
              textAnchor="middle"
              fontSize="5"
              fill="white"
              fontWeight="bold"
            >
              {pendingNotifications > 9 ? '9+' : pendingNotifications}
            </SvgText>
          </G>
        )}
      </Svg>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: 60,
    height: 66,
  },
})
