import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'
import { NotificationRow } from '@/features/notifications/components/notification-row'
import type { NotificationItem } from '@/features/notifications/api/notifications-api'
import { getNotificationContractHref } from '@/features/notifications/lib/notification-link'
import { useNotificationList } from '@/features/notifications/model/use-notification-list'
import { useApp } from '@/hooks/use-app'
import { themeColors } from '@/shared/config/theme'
import { AppHeader } from '@/shared/ui/app-header'
import { Screen } from '@/shared/ui/screen'

export function NotificationsScreen(): React.ReactElement {
  const { refreshUnreadCount, showToast } = useApp()
  const list = useNotificationList({
    onChanged: () => void refreshUnreadCount(),
  })
  const hasUnread = list.items.some(item => !item.isRead)

  const readAll = async (): Promise<void> => {
    if (!(await list.markAllRead())) {
      showToast('Không thể đánh dấu đã đọc. Vui lòng thử lại.', 'error')
    }
  }

  const open = async (item: NotificationItem): Promise<void> => {
    if (!(await list.markRead(item._id))) {
      showToast('Không thể đánh dấu đã đọc. Vui lòng thử lại.', 'error')
    }
    const href = getNotificationContractHref(item)
    if (href) router.push(href as Href)
  }

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5">
        <AppHeader title="Thông báo" showBack />
      </View>

      {list.status === 'loading' ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={themeColors.primary} size="large" />
        </View>
      ) : list.status === 'error' && list.items.length === 0 ? (
        <View className="flex-1 items-center justify-center gap-3 p-8">
          <Ionicons
            name="cloud-offline-outline"
            size={40}
            color={themeColors.muted}
          />
          <Text className="text-center font-body text-sm text-fg">
            Không tải được thông báo. Vui lòng kiểm tra kết nối và thử lại.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void list.refresh()}
            className="min-h-11 items-center justify-center rounded-xl bg-primary px-5"
          >
            <Text className="font-bold text-sm text-white">Thử lại</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={list.items}
          keyExtractor={item => item._id}
          contentContainerStyle={{ padding: 20, gap: 12, flexGrow: 1 }}
          refreshControl={
            <RefreshControl
              refreshing={list.refreshing}
              onRefresh={() => void list.refresh()}
              tintColor={themeColors.primary}
            />
          }
          onEndReached={() => void list.loadMore()}
          onEndReachedThreshold={0.4}
          ListHeaderComponent={
            hasUnread ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void readAll()}
                className="mb-1 min-h-11 flex-row items-center justify-end gap-1"
              >
                <Ionicons
                  name="checkmark-done-outline"
                  size={18}
                  color={themeColors.primary}
                />
                <Text className="font-bold text-sm text-primary">
                  Đánh dấu tất cả đã đọc
                </Text>
              </Pressable>
            ) : null
          }
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center gap-2 p-8">
              <Ionicons
                name="notifications-off-outline"
                size={40}
                color={themeColors.muted}
              />
              <Text className="font-body text-sm text-muted">
                Bạn chưa có thông báo nào
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <NotificationRow item={item} onPress={n => void open(n)} />
          )}
        />
      )}
    </Screen>
  )
}
