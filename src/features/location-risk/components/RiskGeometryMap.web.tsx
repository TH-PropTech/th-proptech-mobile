import { Text, View } from 'react-native'
import type { MobileRiskLayer } from '../api/location-risk-api'

export function RiskGeometryMap({
  layers,
}: {
  layers: MobileRiskLayer[]
}): React.ReactElement | null {
  if (!layers.some(layer => layer.geoJson !== null)) return null
  return (
    <View className="rounded-xl border border-border bg-surface-muted p-4">
      <Text className="text-xs text-muted">
        Bản đồ hình học khả dụng trên ứng dụng iOS và Android.
      </Text>
    </View>
  )
}
