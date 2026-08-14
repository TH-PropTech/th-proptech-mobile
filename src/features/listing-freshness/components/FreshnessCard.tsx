import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import {
  getListingFreshnessMobile,
  type MobileListingFreshness,
} from '../api/listing-freshness-api'

const STATUS_LABELS: Record<MobileListingFreshness['status'], string> = {
  fresh: 'Tin còn mới',
  needs_confirmation: 'Cần chủ nhà xác nhận',
  stale: 'Tin đã cũ',
}

export function FreshnessCard({
  apartmentId,
}: {
  apartmentId: string
}): React.ReactElement {
  const [result, setResult] = useState<MobileListingFreshness | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(false)
    void getListingFreshnessMobile(apartmentId)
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
  }, [apartmentId])

  if (loading) {
    return <ActivityIndicator color={themeColors.primary} />
  }
  if (error || !result) {
    return (
      <Text className="text-xs text-danger">
        Không tải được độ mới tin đăng.
      </Text>
    )
  }

  return (
    <View className="flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4">
      <Ionicons
        name={result.status === 'fresh' ? 'time-outline' : 'warning-outline'}
        size={20}
        color={
          result.status === 'fresh' ? themeColors.success : themeColors.primary
        }
      />
      <View className="flex-1">
        <Text className="text-sm font-bold text-fg">
          {STATUS_LABELS[result.status]}
        </Text>
        <Text className="text-xs text-muted">
          Cập nhật cách đây {result.daysSinceUpdate} ngày ·{' '}
          {new Date(result.lastUpdatedAt).toLocaleDateString('vi-VN')}
        </Text>
      </View>
    </View>
  )
}
