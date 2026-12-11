import { useCallback, useEffect, useState } from 'react'
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'
import {
  listConversations,
  type ConversationSummary,
} from '@/features/direct-messaging/chat-api'
import { themeColors } from '@/shared/config/theme'
import { realtime } from '@/shared/realtime/realtime-client'
import { AppHeader } from '@/shared/ui/app-header'
import { Button } from '@/shared/ui/button'
import { Screen } from '@/shared/ui/screen'

export function formatTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) {
    return 'Hôm qua'
  }
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${day}/${month}`
}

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
      <View className="px-5">
        <AppHeader title="Tin nhắn" showBack />
      </View>
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => void load()} />
        }
        ListEmptyComponent={
          loading ? null : (
            <View className="items-center gap-3 px-6 py-12">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-primary-soft">
                <Ionicons
                  name="chatbubbles-outline"
                  size={26}
                  color={themeColors.primary}
                />
              </View>
              <Text className="text-center text-sm text-muted">
                Chưa có hội thoại. Mở trang căn hộ và bấm nút nhắn tin để bắt
                đầu.
              </Text>
              <Button
                onPress={() =>
                  router.push('/(tabs)/explore' as unknown as Href)
                }
              >
                Khám phá căn hộ
              </Button>
            </View>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Hội thoại với ${item.otherUserName}`}
            onPress={() =>
              router.push({
                pathname: `/messages/${item.id}`,
                params: { title: item.otherUserName },
              } as unknown as Href)
            }
            className="flex-row items-center gap-3 border-b border-border px-4 py-3"
          >
            <View className="h-10 w-10 items-center justify-center rounded-full bg-primary-soft">
              <Ionicons name="person" size={20} color={themeColors.primary} />
            </View>
            <View className="flex-1 gap-0.5">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="flex-1 font-bold text-fg">
                  {item.otherUserName}
                </Text>
                {item.lastMessage ? (
                  <Text className="text-[11px] text-muted">
                    {formatTime(item.lastMessage.createdAt)}
                  </Text>
                ) : null}
              </View>
              <View className="flex-row items-center gap-1">
                <Ionicons
                  name="home-outline"
                  size={12}
                  color={themeColors.muted}
                />
                <Text numberOfLines={1} className="flex-1 text-xs text-fg/80">
                  {item.apartmentTitle}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                className={
                  !item.lastMessage
                    ? 'text-sm italic text-muted'
                    : item.unreadCount > 0
                      ? 'text-sm font-bold text-fg'
                      : 'text-sm text-muted'
                }
              >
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
