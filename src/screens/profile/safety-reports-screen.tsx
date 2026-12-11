import React, { useCallback, useEffect, useState } from 'react'
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Badge } from '@/shared/ui/badge'
import { AppHeader } from '@/shared/ui/app-header'
import { Screen } from '@/shared/ui/screen'
import {
  getMySafetyReportsMobile,
  type MobileSafetyReport,
} from '../../features/safety-reports/api/safety-report-api'
import { useApp } from '@/hooks/use-app'
import { themeColors } from '@/shared/config/theme'

export const SafetyReportsScreen: React.FC = () => {
  const { showToast } = useApp()
  const [reports, setReports] = useState<MobileSafetyReport[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchReports = useCallback(async (): Promise<void> => {
    try {
      const res = await getMySafetyReportsMobile()
      setReports(res.items || [])
    } catch (error: unknown) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Không thể tải báo cáo an toàn',
        'error'
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [showToast])

  useEffect(() => {
    fetchReports()
  }, [fetchReports])

  const onRefresh = (): void => {
    setRefreshing(true)
    fetchReports()
  }

  const getBadgeVariant = (
    status: string
  ): 'warning' | 'primary' | 'success' | 'muted' => {
    switch (status) {
      case 'pending':
        return 'warning'
      case 'investigating':
        return 'primary'
      case 'resolved':
        return 'success'
      default:
        return 'muted'
    }
  }

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5">
        <AppHeader title="Báo cáo an toàn" showBack />
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator color={themeColors.primary} size="large" />
        </View>
      ) : reports.length === 0 ? (
        <View className="flex-1 justify-center items-center p-8">
          <Ionicons
            name="shield-checkmark-outline"
            size={48}
            color={themeColors.success}
          />
          <Text className="font-bold text-base text-fg mt-3">
            Tài khoản của bạn an toàn
          </Text>
          <Text className="text-xs text-muted text-center mt-1">
            Bạn chưa gửi báo cáo vi phạm an toàn nào.
          </Text>
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={item => item._id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <View className="bg-surface rounded-2xl p-4 mb-3 border border-border">
              <View className="flex-row items-center justify-between mb-2">
                <Text
                  className="font-bold text-sm text-fg flex-1 mr-2"
                  numberOfLines={1}
                >
                  {item.targetTitle || `Đối tượng: ${item.targetId}`}
                </Text>
                <Badge variant={getBadgeVariant(item.status)}>
                  {item.status}
                </Badge>
              </View>
              <Text
                className="text-xs text-muted mb-2 leading-5"
                numberOfLines={3}
              >
                {item.description}
              </Text>
              <View className="flex-row justify-between items-center pt-2 border-t border-border/50">
                <Text className="text-[11px] text-muted">
                  Loại: {item.category}
                </Text>
                <Text className="text-[11px] text-muted/70">
                  {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                </Text>
              </View>
            </View>
          )}
        />
      )}
    </Screen>
  )
}
