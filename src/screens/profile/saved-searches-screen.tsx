import React, { useCallback, useEffect, useState } from 'react'
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Pressable,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import {
  getSavedSearchesMobile,
  getSearchAlertsMobile,
  type MobileSavedSearch,
  type MobileSearchAlert,
} from '../../features/saved-searches/api/saved-search-api'
import { SavedSearchCard } from '../../features/saved-searches/components/SavedSearchCard'
import { useApp } from '@/hooks/use-app'
import { CreateSavedSearchModal } from '@/features/saved-searches/components/CreateSavedSearchModal'
import { themeColors } from '@/shared/config/theme'

export const SavedSearchesScreen: React.FC = () => {
  const { showToast } = useApp()
  const [searches, setSearches] = useState<MobileSavedSearch[]>([])
  const [alerts, setAlerts] = useState<MobileSearchAlert[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [createVisible, setCreateVisible] = useState(false)

  const fetchData = useCallback(async (): Promise<void> => {
    try {
      const [searchesRes, alertsRes] = await Promise.all([
        getSavedSearchesMobile(),
        getSearchAlertsMobile(),
      ])
      setSearches(searchesRes.items || [])
      setAlerts(alertsRes.items || [])
    } catch (error: unknown) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Không thể tải tìm kiếm và cảnh báo',
        'error'
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [showToast])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const onRefresh = (): void => {
    setRefreshing(true)
    fetchData()
  }

  return (
    <View className="flex-1 bg-bg">
      <View className="flex-row items-center justify-between px-4 py-3.5 bg-surface border-b border-border">
        <Text className="font-bold text-base text-fg">
          Tìm kiếm đã lưu & Cảnh báo
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setCreateVisible(true)}
          className="flex-row items-center gap-1 rounded-xl bg-primary px-3 py-2"
        >
          <Ionicons name="add" size={16} color="white" />
          <Text className="text-xs font-bold text-white">Lưu mới</Text>
        </Pressable>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator color={themeColors.primary} size="large" />
        </View>
      ) : searches.length === 0 && alerts.length === 0 ? (
        <View className="flex-1 justify-center items-center p-8">
          <Ionicons
            name="bookmark-outline"
            size={48}
            color={themeColors.muted}
          />
          <Text className="font-bold text-base text-fg mt-3">
            Chưa có bộ lọc nào được lưu
          </Text>
          <Text className="text-xs text-muted text-center mt-1">
            Lưu bộ lọc tìm kiếm để nhận thông báo tự động khi có căn hộ mới.
          </Text>
        </View>
      ) : (
        <FlatList
          data={searches}
          keyExtractor={item => item._id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={{ padding: 16 }}
          ListHeaderComponent={
            alerts.length > 0 ? (
              <View className="mb-4 gap-2">
                <Text className="text-xs font-bold uppercase tracking-wide text-muted">
                  Cảnh báo mới
                </Text>
                {alerts.map(alert => (
                  <View
                    key={alert._id}
                    className="rounded-2xl border border-border bg-primary-soft p-3"
                  >
                    <Text
                      className="text-sm font-bold text-fg"
                      numberOfLines={1}
                    >
                      {alert.apartmentTitle}
                    </Text>
                    <Text className="mt-1 text-xs leading-5 text-muted">
                      {alert.matchReason}
                    </Text>
                  </View>
                ))}
                <Text className="mt-2 text-xs font-bold uppercase tracking-wide text-muted">
                  Bộ lọc đã lưu
                </Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => <SavedSearchCard item={item} />}
        />
      )}
      <CreateSavedSearchModal
        visible={createVisible}
        onClose={() => setCreateVisible(false)}
        onSuccess={fetchData}
      />
    </View>
  )
}
