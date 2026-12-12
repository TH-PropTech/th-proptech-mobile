import { useCallback, useEffect, useState } from 'react'
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from 'react-native'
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

type ConversationFilter = 'all' | 'unread'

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
  const [searchQuery, setSearchQuery] = useState('')
  const [filter, setFilter] = useState<ConversationFilter>('all')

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

  const normalizedSearch = searchQuery.trim().toLowerCase()
  const filteredItems = items.filter(item => {
    if (filter === 'unread' && item.unreadCount === 0) return false
    if (!normalizedSearch) return true
    return (
      item.otherUserName.toLowerCase().includes(normalizedSearch) ||
      item.apartmentTitle.toLowerCase().includes(normalizedSearch)
    )
  })
  const isFiltered = filter === 'unread' || normalizedSearch.length > 0

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5">
        <AppHeader title="Tin nhắn" showBack />
      </View>
      <View className="border-b border-border px-4 pb-3">
        <View className="flex-row items-center rounded-xl border border-border bg-surface px-3">
          <Ionicons name="search-outline" size={16} color={themeColors.muted} />
          <TextInput
            accessibilityLabel="Tìm kiếm hội thoại"
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Tìm tên hoặc căn hộ..."
            placeholderTextColor={themeColors.muted}
            className="h-10 flex-1 px-2 text-sm text-fg"
          />
          {searchQuery ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Xóa từ khóa tìm kiếm"
              onPress={() => setSearchQuery('')}
              hitSlop={8}
            >
              <Ionicons
                name="close-circle"
                size={16}
                color={themeColors.muted}
              />
            </Pressable>
          ) : null}
        </View>
        <View className="mt-2 flex-row items-center gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: filter === 'all' }}
            onPress={() => setFilter('all')}
            className={`rounded-full px-3 py-1 ${
              filter === 'all' ? 'bg-primary' : 'bg-surface-muted'
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                filter === 'all' ? 'text-white' : 'text-muted'
              }`}
            >
              Tất cả
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: filter === 'unread' }}
            onPress={() => setFilter('unread')}
            className={`rounded-full px-3 py-1 ${
              filter === 'unread' ? 'bg-primary' : 'bg-surface-muted'
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                filter === 'unread' ? 'text-white' : 'text-muted'
              }`}
            >
              Chưa đọc
            </Text>
          </Pressable>
        </View>
      </View>
      <FlatList
        data={filteredItems}
        keyExtractor={item => item.id}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => void load()} />
        }
        ListEmptyComponent={
          loading ? null : isFiltered ? (
            <View className="items-center gap-2 px-6 py-12">
              <Text className="text-center text-sm text-muted">
                Không tìm thấy hội thoại phù hợp.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setSearchQuery('')
                  setFilter('all')
                }}
              >
                <Text className="text-sm font-semibold text-primary underline">
                  Xóa bộ lọc
                </Text>
              </Pressable>
            </View>
          ) : (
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
        renderItem={({ item }) => {
          const roleLabel = item.myRole === 'tenant' ? 'Chủ nhà' : 'Khách thuê'
          const timeLabel = formatTime(
            item.lastMessage?.createdAt ?? item.updatedAt
          )
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Hội thoại với ${item.otherUserName}`}
              onPress={() =>
                router.push({
                  pathname: `/messages/${item.id}`,
                  params: {
                    title: item.otherUserName,
                    apartmentId: item.apartmentId,
                    apartmentTitle: item.apartmentTitle,
                  },
                } as unknown as Href)
              }
              className="flex-row items-center gap-3 border-b border-border px-4 py-3"
            >
              {item.apartmentImage ? (
                <Image
                  source={{ uri: item.apartmentImage }}
                  accessibilityLabel={item.apartmentTitle}
                  className="h-11 w-11 rounded-xl bg-surface-muted"
                  resizeMode="cover"
                />
              ) : (
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary-soft">
                  <Ionicons
                    name="home-outline"
                    size={20}
                    color={themeColors.primary}
                  />
                </View>
              )}
              <View className="flex-1 gap-0.5">
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-1 flex-row items-center gap-1.5">
                    <Text
                      numberOfLines={1}
                      className="shrink font-bold text-fg"
                    >
                      {item.otherUserName}
                    </Text>
                    <View className="rounded-full bg-primary-soft px-2 py-0.5">
                      <Text className="text-[10px] font-semibold text-primary">
                        {roleLabel}
                      </Text>
                    </View>
                  </View>
                  {timeLabel ? (
                    <Text className="text-[11px] text-muted">{timeLabel}</Text>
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
          )
        }}
      />
    </Screen>
  )
}
