import * as React from 'react'
import { View, Text } from 'react-native'
import Svg, { Circle, G } from 'react-native-svg'

interface MatchScoreRingProps {
  score: number
  size?: number
  strokeWidth?: number
}

export function MatchScoreRing({
  score,
  size = 64,
  strokeWidth = 5,
}: MatchScoreRingProps): React.ReactElement {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const strokeDashoffset = circumference - (score / 100) * circumference

  // Color selection based on match score
  let scoreColor = '#9F3F2A' // Terracotta (low)
  if (score >= 80) {
    scoreColor = '#6B8E4E' // Olive (high)
  } else if (score >= 60) {
    scoreColor = '#E9A23B' // Gold (mid)
  }

  return (
    <View
      className="items-center justify-center"
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
          {/* Base Circle */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#E3D8D0"
            strokeWidth={strokeWidth}
            fill="transparent"
            opacity={0.3}
          />
          {/* Progress Circle */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={scoreColor}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </G>
      </Svg>
      <View className="absolute items-center justify-center">
        <Text
          style={{ color: scoreColor, fontFamily: 'BeVietnamPro_700Bold' }}
          className="text-sm font-bold text-center"
        >
          {Math.round(score)}%
        </Text>
      </View>
    </View>
  )
}

