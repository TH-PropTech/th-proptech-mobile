import { Ionicons } from '@expo/vector-icons'
import { Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import type { MobileQualityScore } from '../api/listing-quality-api'
const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  photos: 'camera-outline',
  description: 'document-text-outline',
  completeness: 'list-outline',
  amenities: 'sparkles-outline',
  freshness: 'time-outline',
  location: 'location-outline',
}
export function QualityScoreCard({
  result,
}: {
  result: MobileQualityScore
}): React.ReactElement {
  return (
    <View className="gap-4 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-xs text-muted">Chất lượng tin đăng</Text>
          <Text className="font-display text-3xl font-bold text-fg">
            {result.score}
            <Text className="text-base text-muted">/100</Text>
          </Text>
        </View>
        <Text className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
          {result.grade}
        </Text>
      </View>
      {result.breakdown.map(item => (
        <View key={item.category}>
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1">
              <Ionicons
                name={ICONS[item.category] ?? 'list-outline'}
                size={14}
                color={themeColors.primary}
              />
              <Text className="text-xs text-fg">{item.label}</Text>
            </View>
            <Text className="text-xs text-muted">
              {item.score}/{item.maxScore}
            </Text>
          </View>
          <View className="mt-1 h-2 overflow-hidden rounded-full bg-surface-muted">
            <View
              className="h-full bg-primary"
              style={{ width: `${(item.score / item.maxScore) * 100}%` }}
            />
          </View>
        </View>
      ))}
      {result.checklist.length ? (
        <View className="gap-2 border-t border-border pt-3">
          <Text className="font-bold text-sm text-fg">Việc cần cải thiện</Text>
          {result.checklist.map(item => (
            <View key={item.id} className="flex-row gap-2">
              <Ionicons
                name="ellipse-outline"
                size={14}
                color={themeColors.muted}
              />
              <Text className="flex-1 text-xs text-muted">{item.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}
