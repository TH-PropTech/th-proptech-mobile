import * as React from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'

export function TopoPattern(): React.ReactElement {
  return (
    <View
      style={StyleSheet.absoluteFillObject}
      pointerEvents="none"
      className="opacity-10"
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 375 812"
        fill="none"
        preserveAspectRatio="none"
      >
        {/* Top Left Curves */}
        <Path
          d="M-50 100 C 100 20, 200 180, 400 80 C 450 60, 500 100, 550 90"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.5"
        />
        <Path
          d="M-50 120 C 100 40, 200 200, 400 100 C 450 80, 500 120, 550 110"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.4"
        />
        <Path
          d="M-50 140 C 100 60, 200 220, 400 120 C 450 100, 500 140, 550 130"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.3"
        />

        {/* Mid Right Curves */}
        <Path
          d="M-20 400 C 150 280, 250 420, 400 320 C 450 290, 500 350, 550 330"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.4"
        />
        <Path
          d="M-20 420 C 150 300, 250 440, 400 340 C 450 310, 500 370, 550 350"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.3"
        />

        {/* Bottom Left Curves */}
        <Path
          d="M-50 650 C 100 580, 200 720, 400 630 C 450 600, 500 660, 550 640"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.4"
        />
        <Path
          d="M-50 670 C 100 600, 200 740, 400 650 C 450 620, 500 680, 550 660"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.3"
        />
      </Svg>
    </View>
  )
}
