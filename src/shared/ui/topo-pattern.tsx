import * as React from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'

export function TopoPattern(): React.ReactElement {
  return (
    <View
      style={StyleSheet.absoluteFillObject}
      pointerEvents="none"
      className="opacity-25"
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
          opacity="0.6"
          fill="none"
        />
        <Path
          d="M-50 120 C 100 40, 200 200, 400 100 C 450 80, 500 120, 550 110"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.5"
          fill="none"
        />
        <Path
          d="M-50 140 C 100 60, 200 220, 400 120 C 450 100, 500 140, 550 130"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.4"
          fill="none"
        />
        <Path
          d="M-50 160 C 100 80, 200 240, 400 140 C 450 120, 500 160, 550 150"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.3"
          fill="none"
        />
        <Path
          d="M-50 180 C 100 100, 200 260, 400 160 C 450 140, 500 180, 550 170"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.2"
          fill="none"
        />

        {/* Mid Right Curves */}
        <Path
          d="M-20 400 C 150 280, 250 420, 400 320 C 450 290, 500 350, 550 330"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.5"
          fill="none"
        />
        <Path
          d="M-20 420 C 150 300, 250 440, 400 340 C 450 310, 500 370, 550 350"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.4"
          fill="none"
        />
        <Path
          d="M-20 440 C 150 320, 250 460, 400 360 C 450 330, 500 390, 550 370"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.3"
          fill="none"
        />
        <Path
          d="M-20 460 C 150 340, 250 480, 400 380 C 450 350, 500 410, 550 390"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.2"
          fill="none"
        />

        {/* Bottom Left Curves */}
        <Path
          d="M-50 650 C 100 580, 200 720, 400 630 C 450 600, 500 660, 550 640"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.5"
          fill="none"
        />
        <Path
          d="M-50 670 C 100 600, 200 740, 400 650 C 450 620, 500 680, 550 660"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.4"
          fill="none"
        />
        <Path
          d="M-50 690 C 100 620, 200 760, 400 670 C 450 640, 500 700, 550 680"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.3"
          fill="none"
        />
        <Path
          d="M-50 710 C 100 640, 200 780, 400 690 C 450 660, 500 720, 550 700"
          stroke="#C65A3A"
          strokeWidth="1.2"
          opacity="0.2"
          fill="none"
        />
      </Svg>
    </View>
  )
}
