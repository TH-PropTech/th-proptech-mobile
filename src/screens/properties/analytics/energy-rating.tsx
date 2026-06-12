import { Text, View, Pressable } from 'react-native'
import Svg, { Line, Circle } from 'react-native-svg'
import type { AnalyticsSectionProps } from './types'

export function EnergyRating({
  onExplain,
}: AnalyticsSectionProps): React.ReactElement {
  const levels = [
    { level: 'A', desc: 'Tiết kiệm', active: true },
    { level: 'B', desc: 'Tốt', active: false },
    { level: 'C', desc: 'TB', active: false },
    { level: 'D', desc: 'Tiêu hao', active: false },
    { level: 'E', desc: 'Hao phí', active: false },
  ]

  const costs = [
    { label: 'Điện bình quân', value: '820K đ/tháng' },
    { label: 'Nước bình quân', value: '145K đ/tháng' },
    { label: 'Phí quản lý', value: '950K đ/tháng' },
    { label: 'Mạng Internet', value: '250K đ/tháng' },
  ]

  const handleExplain = (): void => {
    onExplain({
      title: 'Thuật toán tính nhãn năng lượng và chi phí',
      description:
        'Phân hạng hiệu suất năng lượng (A đến E) giúp dự đoán lượng điện năng tiêu thụ và chi phí tiện ích đi kèm.',
      formula: 'Cost = Điện + Nước + Phí_quản_lý + Internet',
      steps: [
        'Hạng A: Thiết bị Inverter tiết kiệm điện, cách nhiệt tốt.',
        'Điện sinh hoạt: Ước tính từ công suất điều hòa, tủ lạnh, bếp.',
        'Phí quản lý: Tính trên diện tích căn hộ theo biểu phí BQL.',
      ],
    })
  }

  return (
    <View className="bg-white border border-border rounded-3xl p-5 gap-3">
      <View className="flex-row items-center justify-between w-full">
        <View className="flex-row items-center gap-2">
          <View className="h-2.5 w-2.5 rounded-full bg-primary" />
          <Text className="font-display font-extrabold text-base text-fg">
            Hiệu suất & Chi phí vận hành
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

      <View className="flex-row items-center bg-surface-muted border border-border p-1.5 rounded-2xl justify-between">
        {levels.map((item, idx) => (
          <View
            key={idx}
            className={`flex-1 py-2 rounded-xl border items-center justify-center ${
              item.active
                ? 'bg-success border-success'
                : 'bg-white border-border shadow-sm'
            }`}
          >
            <Text
              className={`font-display font-black text-sm ${item.active ? 'text-white' : 'text-fg'}`}
            >
              {item.level}
            </Text>
            <Text
              className={`text-[9px] font-bold mt-0.5 ${item.active ? 'text-white' : 'text-muted-foreground'}`}
            >
              {item.desc}
            </Text>
          </View>
        ))}
      </View>

      <View className="flex-row flex-wrap gap-3 mt-1">
        {costs.map((item, idx) => (
          <View
            key={idx}
            className="bg-white border border-border rounded-xl p-3.5 flex-1 min-w-[45%] shadow-sm"
          >
            <Text className="font-body text-[10px] text-muted-foreground font-extrabold uppercase tracking-wider">
              {item.label}
            </Text>
            <Text className="font-extrabold text-xs text-fg mt-1">
              {item.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  )
}
