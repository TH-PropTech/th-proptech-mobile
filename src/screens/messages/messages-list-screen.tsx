import { useCallback, useEffect, useState } from 'react'
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native'
import { router, type Href } from 'expo-router'
import {
  listConversations,
  type ConversationSummary,
} from '@/features/direct-messaging/chat-api'
import { realtime } from '@/shared/realtime/realtime-client'
import { AppHeader } from '@/shared/ui/app-header'
import { Screen } from '@/shared/ui/screen'

export function MessagesListScreen(): React.ReactElement {
  const [items, setItems] = useState<ConversationSummary[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (): Promise<void> => {
    try {
      setItems(await listConversations())
    } catch {
      // Giữ danh sách cũ; kéo để tải lại.
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    const reload = (): void => void load()
    const offMessage = realtime.on('chat:message', reload, reload)
    const offRead = realtime.on('chat:read', reload)
    return () => {
      offMessage()
      offRead()
    }
  }, [load])

  return (
    <Screen scroll={false} padded={false}>
      <AppHeader title="Tin nhắn" showBack />
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => void load()} />
        }
        ListEmptyComponent={
          loading ? null : (
            <Text className="p-6 text-center text-sm text-muted">
              Chưa có hội thoại. Mở trang căn hộ và bấm nút nhắn tin để bắt đầu.
            </Text>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Hội thoại với ${item.otherUserName}`}
            onPress={() => router.push(`/messages/${item.id}` as Href)}
            className="flex-row items-center gap-3 border-b border-border px-4 py-3"
          >
            <View className="flex-1 gap-0.5">
              <Text className="font-bold text-fg">{item.otherUserName}</Text>
              <Text numberOfLines={1} className="text-xs text-muted">
                {item.apartmentTitle}
              </Text>
              <Text numberOfLines={1} className="text-sm text-fg">
                {item.lastMessage?.content ?? 'Chưa có tin nhắn'}
              </Text>
            </View>
            {item.unreadCount > 0 ? (
              <View className="min-w-6 items-center rounded-full bg-primary px-2 py-0.5">
                <Text className="text-xs font-bold text-white">
                  {item.unreadCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        )}
      />
    </Screen>
  )
}
