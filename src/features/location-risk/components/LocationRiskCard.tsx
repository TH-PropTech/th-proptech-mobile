import { Ionicons } from '@expo/vector-icons'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, Switch, Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import {
  getLocationRiskMobile,
  type MobileRiskScore,
} from '../api/location-risk-api'
import { RiskGeometryMap } from './RiskGeometryMap'

export function LocationRiskCard({
  apartmentId,
}: {
  apartmentId: string
}): React.ReactElement {
  const [result, setResult] = useState<MobileRiskScore | null>(null)
  const [weights, setWeights] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const load = useCallback(
    async (customWeights?: Record<string, number>): Promise<void> => {
      setLoading(true)
      setError(false)
      try {
        setResult(await getLocationRiskMobile(apartmentId, customWeights))
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    },
    [apartmentId]
  )

  useEffect(() => {
    void load()
  }, [load])

  if (loading && !result) {
    return <ActivityIndicator color={themeColors.primary} />
  }
  if (error && !result) {
    return (
      <Text className="text-xs text-danger">
        Không tải được rủi ro khu vực.
      </Text>
    )
  }
  if (!result || result.status === 'insufficient_data') {
    return (
      <View className="rounded-2xl border border-border bg-surface p-4">
        <Text className="text-sm font-bold text-fg">Rủi ro khu vực</Text>
        <Text className="mt-1 text-xs text-muted">Chưa đủ dữ liệu.</Text>
      </View>
    )
  }

  const visibleLayers = result.layers.filter(
    layer => (weights[layer.layerType] ?? 1) > 0
  )
  return (
    <View className="gap-4 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Ionicons
            name="shield-outline"
            size={18}
            color={themeColors.primary}
          />
          <Text className="font-display text-base font-bold text-fg">
            Rủi ro khu vực
          </Text>
        </View>
        <Text className="text-lg font-bold text-primary">
          {result.score}/100
        </Text>
      </View>
      <Text className="text-xs text-muted">
        Điểm tham khảo, không dùng để loại căn hộ.
      </Text>
      {result.layers.map(layer => {
        const weight = weights[layer.layerType] ?? 1
        return (
          <View
            key={layer._id}
            className="gap-2 rounded-xl bg-surface-muted p-3"
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-2">
                <Text className="text-sm font-semibold text-fg">
                  {layer.layerType} · {layer.severity}/100
                </Text>
                <Text className="text-xs text-muted">
                  {layer.source} · Tin cậy {Math.round(layer.confidence * 100)}%
                </Text>
                <Text className="text-xs text-muted">
                  Cập nhật{' '}
                  {new Date(layer.timestamp).toLocaleDateString('vi-VN')}
                </Text>
              </View>
              <Switch
                value={weight > 0}
                onValueChange={enabled =>
                  setWeights(current => ({
                    ...current,
                    [layer.layerType]: enabled ? 1 : 0,
                  }))
                }
                trackColor={{ true: themeColors.primary }}
              />
            </View>
            {weight > 0 ? (
              <View className="flex-row items-center justify-between">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Giảm trọng số ${layer.layerType}`}
                  disabled={weight <= 0.5}
                  onPress={() =>
                    setWeights(current => ({
                      ...current,
                      [layer.layerType]: Math.max(0.5, weight - 0.5),
                    }))
                  }
                  className="h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface disabled:opacity-40"
                >
                  <Ionicons name="remove" size={18} color={themeColors.fg} />
                </Pressable>
                <Text className="text-xs font-bold text-fg">
                  Trọng số {weight.toFixed(1)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Tăng trọng số ${layer.layerType}`}
                  disabled={weight >= 2}
                  onPress={() =>
                    setWeights(current => ({
                      ...current,
                      [layer.layerType]: Math.min(2, weight + 0.5),
                    }))
                  }
                  className="h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface disabled:opacity-40"
                >
                  <Ionicons name="add" size={18} color={themeColors.fg} />
                </Pressable>
              </View>
            ) : null}
          </View>
        )
      })}
      <Pressable
        accessibilityRole="button"
        disabled={loading}
        onPress={() => void load(weights)}
        className="min-h-12 items-center justify-center rounded-xl border border-border bg-surface-muted px-4 disabled:opacity-50"
      >
        {loading ? (
          <ActivityIndicator color={themeColors.primary} />
        ) : (
          <Text className="text-sm font-bold text-fg">
            Tính lại theo trọng số
          </Text>
        )}
      </Pressable>
      <RiskGeometryMap layers={visibleLayers} />
      {!visibleLayers.some(layer => layer.geoJson !== null) ? (
        <Text className="text-xs text-muted">
          Nguồn chưa cung cấp dữ liệu hình học để hiển thị bản đồ.
        </Text>
      ) : null}
    </View>
  )
}
