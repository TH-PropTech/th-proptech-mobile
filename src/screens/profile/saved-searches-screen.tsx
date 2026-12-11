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
  markAllSearchAlertsReadMobile,
  markSearchAlertReadMobile,
  type MobileSavedSearch,
  type MobileSearchAlert,
} from '../../features/saved-searches/api/saved-search-api'
import { SavedSearchCard } from '../../features/saved-searches/components/SavedSearchCard'
import { useApp } from '@/hooks/use-app'
import { CreateSavedSearchModal } from '@/features/saved-searches/components/CreateSavedSearchModal'
import { AppHeader } from '@/shared/ui/app-header'
import { Screen } from '@/shared/ui/screen'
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

  const markAlertRead = async (alertId: string): Promise<void> => {
    try {
      await markSearchAlertReadMobile(alertId)
      setAlerts(current =>
        current.map(alert =>
          alert._id === alertId ? { ...alert, isRead: true } : alert
        )
      )
    } catch (error: unknown) {
      showToast(
        error instanceof Error ? error.message : 'Không thể cập nhật cảnh báo',
        'error'
      )
    }
  }

  const markAllAlertsRead = async (): Promise<void> => {
    try {
      await markAllSearchAlertsReadMobile()
      setAlerts(current => current.map(alert => ({ ...alert, isRead: true })))
      showToast('Đã đánh dấu tất cả cảnh báo là đã đọc', 'success')
    } catch (error: unknown) {
      showToast(
        error instanceof Error ? error.message : 'Không thể cập nhật cảnh báo',
        'error'
      )
    }
  }

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5">
        <AppHeader
          title="Tìm kiếm đã lưu"
          showBack
          actions={
            <Pressable
              accessibilityRole="button"
              onPress={() => setCreateVisible(true)}
              className="flex-row items-center gap-1 rounded-xl bg-primary px-3 py-2 min-h-[40px]"
            >
              <Ionicons name="add" size={16} color="white" />
              <Text className="text-xs font-bold text-white">Lưu mới</Text>
            </Pressable>
          }
        />
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator color={themeColors.primary} size="large" />
        </View>
      ) : searches.length === 0 && alerts.length === 0 ? (
        <View className="flex-1 justify-center items-center p-8">
          <View className="h-16 w-16 rounded-full bg-primary-soft items-center justify-center mb-3">
            <Ionicons
              name="bookmark-outline"
              size={30}
              color={themeColors.primary}
            />
          </View>
          <Text className="font-display font-bold text-base text-fg text-center">
            Chưa có bộ lọc nào được lưu
          </Text>
          <Text className="text-xs text-muted text-center mt-1.5 leading-5 max-w-xs">
            Lưu bộ lọc tìm kiếm để nhận thông báo tự động khi có căn hộ mới phù
            hợp với nhu cầu của bạn.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCreateVisible(true)}
            className="mt-5 flex-row items-center gap-1.5 rounded-xl bg-primary px-5 min-h-11 justify-center active:opacity-90"
          >
            <Ionicons name="add" size={18} color="white" />
            <Text className="text-xs font-bold text-white">
              Tạo bộ lọc đầu tiên
            </Text>
          </Pressable>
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
            <View className="gap-2">
              {alerts.length > 0 ? (
                <View className="mb-3 gap-2">
                  <Text className="text-xs font-bold uppercase tracking-wide text-muted">
                    Cảnh báo mới
                  </Text>
                  {alerts.map(alert => (
                    <Pressable
                      key={alert._id}
                      accessibilityRole="button"
                      onPress={() =>
                        !alert.isRead && void markAlertRead(alert._id)
                      }
                      className={`rounded-2xl border p-3.5 ${
                        alert.isRead
                          ? 'border-border bg-surface'
                          : 'border-primary/25 bg-primary-soft'
                      }`}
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
                    </Pressable>
                  ))}
                  {alerts.some(alert => !alert.isRead) ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => void markAllAlertsRead()}
                      className="py-1.5 self-start"
                    >
                      <Text className="text-xs font-bold text-primary">
                        Đánh dấu tất cả đã đọc
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
              {searches.length > 0 ? (
                <Text className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">
                  Bộ lọc đã lưu
                </Text>
              ) : null}
            </View>
          }
          renderItem={({ item }) => (
            <SavedSearchCard
              item={item}
              onDeleted={searchId =>
                setSearches(current =>
                  current.filter(search => search._id !== searchId)
                )
              }
            />
          )}
        />
      )}
      <CreateSavedSearchModal
        visible={createVisible}
        onClose={() => setCreateVisible(false)}
        onSuccess={fetchData}
      />
    </Screen>
  )
}
