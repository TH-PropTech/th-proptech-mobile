import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { formatCurrency } from '@/shared/lib/format'
import { themeColors } from '@/shared/config/theme'
import {
  getPriceBenchmarkMobile,
  type MobilePriceBenchmark,
  type MobilePriceBenchmarkCriteria,
} from '../api/price-benchmark-api'

const CLASSIFICATION_LABELS: Record<
  MobilePriceBenchmark['classification'],
  string
> = {
  below_market: 'Thấp hơn mặt bằng',
  fair_range: 'Trong khoảng phổ biến',
  above_market: 'Cao hơn mặt bằng',
  not_enough_data: 'Chưa đủ dữ liệu',
}

export function PriceBenchmarkCard({
  criteria,
}: {
  criteria: MobilePriceBenchmarkCriteria
}): React.ReactElement {
  const { area, bedrooms, district, furniture, priceMonthly } = criteria
  const [result, setResult] = useState<MobilePriceBenchmark | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(false)
    void getPriceBenchmarkMobile({
      district,
      bedrooms,
      priceMonthly,
      ...(area !== undefined ? { area } : {}),
      ...(furniture ? { furniture } : {}),
    })
      .then(data => {
        if (active) setResult(data)
      })
      .catch(() => {
        if (active) setError(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [area, bedrooms, district, furniture, priceMonthly])

  if (loading) return <ActivityIndicator color={themeColors.primary} />
  if (error || !result) {
    return (
      <Text className="text-xs text-danger">Không tải được benchmark giá.</Text>
    )
  }

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-center gap-2">
        <Ionicons
          name="stats-chart-outline"
          size={18}
          color={themeColors.primary}
        />
        <Text className="font-display text-base font-bold text-fg">
          Mặt bằng giá khu vực
        </Text>
      </View>
      {result.classification === 'not_enough_data' || result.median === null ? (
        <Text className="text-sm text-muted">Chưa đủ dữ liệu so sánh.</Text>
      ) : (
        <>
          <Text className="text-sm text-fg">
            Trung vị: {formatCurrency(result.median)}
          </Text>
          <Text className="text-xs text-muted">
            {CLASSIFICATION_LABELS[result.classification]} ·{' '}
            {result.sampleCount} căn so sánh
          </Text>
          <Text className="text-xs text-muted">
            Tính lúc {new Date(result.calculatedAt).toLocaleString('vi-VN')}
          </Text>
        </>
      )}
    </View>
  )
}
