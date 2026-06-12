import { Text, View } from 'react-native'

const stats = [
  { value: '360°', label: 'VR Tour', sub: 'Xem từng phòng' },
  { value: '7', label: 'Bước quy trình', sub: 'Số hóa hoàn toàn' },
  { value: '100%', label: 'Blockchain', sub: 'Chống sửa đổi' },
  { value: 'AI', label: 'Gợi ý thông minh', sub: 'Cá nhân hóa' },
]

export function StatsStrip(): React.ReactElement {
  return (
    <View className="mx-5 bg-surface border border-border rounded-2xl p-4 shadow-sm">
      <View className="flex-row flex-wrap">
        {stats.map(stat => (
          <View key={stat.label} className="w-1/2 items-center py-2.5">
            <Text className="font-display text-2xl font-bold text-primary">
              {stat.value}
            </Text>
            <Text className="font-semibold text-xs text-fg mt-1">
              {stat.label}
            </Text>
            <Text className="font-body text-[11px] text-muted mt-0.5">
              {stat.sub}
            </Text>
          </View>
        ))}
      </View>
    </View>
  )
}
