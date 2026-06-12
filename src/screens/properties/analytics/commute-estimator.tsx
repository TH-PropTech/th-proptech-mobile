import React from 'react'
import { Text, View, Pressable, ScrollView } from 'react-native'
import Svg, { Line, Circle } from 'react-native-svg'
import type { AnalyticsSectionProps } from './types'

interface CommuteData {
  distance: string
  transit: { motor: number; car: number; bus: number }
}

const DESTINATION_DATA: Record<string, CommuteData> = {
  Q1: { distance: '5.8 km', transit: { motor: 15, car: 18, bus: 30 } },
  Q3: { distance: '7.2 km', transit: { motor: 20, car: 22, bus: 35 } },
  Q9: { distance: '14.5 km', transit: { motor: 30, car: 35, bus: 60 } },
  TD: { distance: '12.2 km', transit: { motor: 25, car: 28, bus: 50 } },
  TSN: { distance: '8.5 km', transit: { motor: 22, car: 25, bus: 40 } },
}

const DESTINATION_LABELS: Record<string, string> = {
  Q1: 'Quận 1',
  Q3: 'Quận 3',
  Q9: 'Quận 9',
  TD: 'Thủ Đức',
  TSN: 'Sân bay',
}

export function CommuteEstimator({
  onExplain,
}: AnalyticsSectionProps): React.ReactElement {
  const [destination, setDestination] = React.useState<string>('Q1')
  const commute = (DESTINATION_DATA[destination] ||
    DESTINATION_DATA.Q1) as CommuteData

  const handleExplain = (): void => {
    onExplain({
      title: 'Công thức ước tính thời gian di chuyển',
      description:
        'Khoảng cách tính bằng Haversine từ tọa độ GPS. Thời gian dựa trên tốc độ trung bình tại TP.HCM.',
      formula: 'T = (Quãng_đường / Vận_tốc) * 60 phút',
      steps: [
        'Xe máy: 28km/h, giờ cao điểm tăng 75%.',
        'Ô tô/Taxi: 24km/h, giờ cao điểm tăng 100%.',
        'Xe Bus: 18km/h, giờ cao điểm tăng 80%.',
      ],
    })
  }

  const transitItems = [
    {
      label: 'Xe máy (Dự kiến)',
      val: commute.transit.motor,
      color: 'bg-primary',
    },
    {
      label: 'Xe ô tô / Taxi (Dự kiến)',
      val: commute.transit.car,
      color: 'bg-accent',
    },
    {
      label: 'Xe Bus công cộng (Dự kiến)',
      val: commute.transit.bus,
      color: 'bg-muted-foreground/50',
    },
  ]

  return (
    <View className="bg-white border border-border rounded-3xl p-5 gap-3">
      <View className="flex-row items-center justify-between w-full">
        <View className="flex-row items-center gap-2">
          <View className="h-2.5 w-2.5 rounded-full bg-primary" />
          <Text className="font-display font-extrabold text-base text-fg">
            Ước tính thời gian di chuyển
          </Text>
        </View>
        <Pressable onPress={handleExplain} className="p-1 active:opacity-60">
          <Svg height="20" width="20" viewBox="0 0 24 24">
            <Circle
              cx="12"
              cy="12"
              r="9"
              stroke="#8E7A6E"
              strokeWidth="2"
              fill="none"
            />
            <Circle cx="12" cy="8" r="1.2" fill="#8E7A6E" />
            <Line
              x1="12"
              y1="11.5"
              x2="12"
              y2="16.5"
              stroke="#8E7A6E"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </Svg>
        </Pressable>
      </View>
      <Text className="font-body text-xs text-muted-foreground font-semibold leading-5">
        Chọn điểm đến để ước lượng khoảng cách và thời gian đi lại.
      </Text>

      <View className="border border-border rounded-2xl p-4 bg-surface-muted/20 gap-4">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="flex-row gap-2"
        >
          {Object.keys(DESTINATION_LABELS).map(key => (
            <Pressable
              key={key}
              onPress={() => setDestination(key)}
              className={`px-4 py-2.5 rounded-xl border shadow-sm ${
                destination === key
                  ? 'bg-primary border-primary'
                  : 'bg-white border-border'
              }`}
            >
              <Text
                className={`font-bold text-xs ${destination === key ? 'text-white' : 'text-fg'}`}
              >
                {DESTINATION_LABELS[key]}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View className="flex-row justify-between items-center border-t border-border/40 pt-3.5">
          <Text className="font-body text-xs font-bold text-fg/80">
            Khoảng cách địa lý:
          </Text>
          <Text className="font-display font-black text-sm text-primary">
            {commute.distance}
          </Text>
        </View>

        <View className="gap-3 mt-1">
          {transitItems.map((item, idx) => (
            <View key={idx} className="gap-1.5">
              <View className="flex-row justify-between items-center">
                <Text className="font-bold text-xs text-fg">{item.label}</Text>
                <Text className="font-mono font-bold text-xs text-muted-foreground">
                  {item.val} phút
                </Text>
              </View>
              <View className="h-3 w-full bg-white border border-border rounded-full overflow-hidden shadow-inner">
                <View
                  style={{ width: `${Math.min(item.val * 1.5, 100)}%` }}
                  className={`h-full ${item.color}`}
                />
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  )
}
