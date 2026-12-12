import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'
import { useApp } from '@/hooks/use-app'
import { setActiveConversation } from '@/features/direct-messaging/active-conversation'
import {
  groupMessages,
  type GroupedMessageMeta,
} from '@/features/direct-messaging/message-grouping'
import { useChatThread } from '@/features/direct-messaging/use-chat-thread'
import { themeColors } from '@/shared/config/theme'
import { AppHeader } from '@/shared/ui/app-header'
import { Screen } from '@/shared/ui/screen'
import {
  KeyboardComposer,
  KeyboardListSpacer,
} from '@/shared/ui/keyboard-composer'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const SCROLL_LATEST_THRESHOLD = 160

const QUICK_REPLIES = [
  'Căn này còn trống không ạ?',
  'Cho em đặt lịch xem phòng',
  'Chi phí điện nước tính thế nào?',
] as const

function formatTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function ChatScreen({
  conversationId,
  title,
  apartmentId,
  apartmentTitle,
}: {
  conversationId: string
  title?: string | undefined
  apartmentId?: string | undefined
  apartmentTitle?: string | undefined
}): React.ReactElement {
  const { user } = useApp()
  const currentUserId = user.id || null
  const { messages, failed, pending, loading, send, retry } = useChatThread(
    conversationId,
    currentUserId
  )
  useEffect(() => {
    setActiveConversation(conversationId)
    return (): void => setActiveConversation(null)
  }, [conversationId])

  const [text, setText] = useState('')
  const [showScrollLatest, setShowScrollLatest] = useState(false)
  const listRef = useRef<FlatList<GroupedMessageMeta>>(null)
  const insets = useSafeAreaInsets()

  // Danh sách đảo ngược: tin mới nhất ở index 0, nằm sát composer.
  const invertedMessages = useMemo(
    () => [...groupMessages(messages, { pending, failed })].reverse(),
    [messages, pending, failed]
  )

  const handleSend = (): void => {
    if (!text.trim()) return
    send(text)
    setText('')
  }

  const handleScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ): void => {
    setShowScrollLatest(
      event.nativeEvent.contentOffset.y > SCROLL_LATEST_THRESHOLD
    )
  }

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5">
        <AppHeader
          title={title || 'Trò chuyện'}
          {...(apartmentTitle ? { subtitle: apartmentTitle } : {})}
          showBack
          actions={
            apartmentId ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Xem căn hộ"
                onPress={() =>
                  router.push(`/properties/${apartmentId}` as unknown as Href)
                }
                className="flex-row items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 active:bg-surface-muted"
              >
                <Ionicons
                  name="home-outline"
                  size={14}
                  color={themeColors.fg}
                />
                <Text className="text-xs font-semibold text-fg">
                  Xem căn hộ
                </Text>
              </Pressable>
            ) : undefined
          }
        />
      </View>
      <View className="relative flex-1">
        {loading ? (
          <ActivityIndicator className="mt-6" color={themeColors.primary} />
        ) : null}
        <FlatList
          ref={listRef}
          inverted
          className="flex-1 bg-surface-muted"
          contentContainerClassName="p-3"
          data={invertedMessages}
          keyExtractor={item => item.message.clientMessageId}
          onScroll={handleScroll}
          scrollEventThrottle={100}
          ListHeaderComponent={<KeyboardListSpacer />}
          ListEmptyComponent={
            loading ? null : (
              <View className="items-center px-4 py-8">
                <Text className="text-center text-xs text-muted">
                  Chưa có tin nhắn. Hãy gửi lời chào hoặc chọn gợi ý nhanh:
                </Text>
                <View className="mt-3 flex-row flex-wrap justify-center gap-2">
                  {QUICK_REPLIES.map(reply => (
                    <Pressable
                      key={reply}
                      accessibilityRole="button"
                      onPress={() => setText(reply)}
                      className="rounded-full border border-border bg-surface px-3 py-1.5"
                    >
                      <Text className="text-xs font-medium text-fg">
                        {reply}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )
          }
          renderItem={({ item }) => {
            const {
              message,
              showDateDivider,
              dateLabel,
              isGroupStart,
              showTimestamp,
            } = item
            const mine = message.senderId === currentUserId
            const isFailed = failed.has(message.clientMessageId)
            const isPending = pending.has(message.clientMessageId)
            return (
              <View>
                {showDateDivider && dateLabel ? (
                  <View className="my-2.5 items-center">
                    <View className="rounded-full border border-border bg-surface px-2.5 py-0.5">
                      <Text className="text-[11px] font-medium text-muted">
                        {dateLabel}
                      </Text>
                    </View>
                  </View>
                ) : null}
                <View
                  className={`${mine ? 'items-end' : 'items-start'} ${
                    isGroupStart ? 'mt-2.5' : 'mt-0.5'
                  }`}
                >
                  <View
                    className={`max-w-[80%] rounded-2xl px-3 py-2 ${
                      mine ? 'bg-primary' : 'border border-border bg-surface'
                    } ${isPending ? 'opacity-60' : ''}`}
                  >
                    <Text className={mine ? 'text-white' : 'text-fg'}>
                      {message.content}
                    </Text>
                  </View>
                  {showTimestamp ? (
                    <Text className="mt-0.5 text-[11px] text-muted">
                      {isPending
                        ? 'Đang gửi...'
                        : formatTime(message.createdAt)}
                    </Text>
                  ) : null}
                  {isFailed ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => retry(message.clientMessageId)}
                    >
                      <Text className="mt-0.5 text-[11px] font-semibold text-danger">
                        Gửi lỗi, chạm để thử lại
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            )
          }}
        />
        {showScrollLatest ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tin mới nhất"
            onPress={() =>
              listRef.current?.scrollToOffset({ offset: 0, animated: true })
            }
            className="absolute bottom-20 right-3 flex-row items-center gap-1 rounded-full border border-border bg-surface px-3 py-1.5 shadow-sm"
          >
            <Ionicons name="arrow-down" size={14} color={themeColors.fg} />
            <Text className="text-xs font-semibold text-fg">Tin mới nhất</Text>
          </Pressable>
        ) : null}
        <KeyboardComposer
          closedPadding={insets.bottom}
          className="border-t border-border bg-surface"
        >
          <View className="flex-row items-end gap-2 p-2">
            <TextInput
              accessibilityLabel="Nội dung tin nhắn"
              multiline
              textAlignVertical="top"
              value={text}
              onChangeText={setText}
              maxLength={2000}
              placeholder="Nhập tin nhắn..."
              placeholderTextColor={themeColors.muted}
              style={{ maxHeight: 112 }}
              className="min-h-11 flex-1 rounded-xl border border-border bg-surface px-3 py-2.5 text-fg"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Gửi tin nhắn"
              disabled={!text.trim()}
              onPress={handleSend}
              className="h-11 w-11 items-center justify-center rounded-xl bg-primary"
            >
              <Ionicons name="send" size={18} color="#FFFDF9" />
            </Pressable>
          </View>
        </KeyboardComposer>
      </View>
    </Screen>
  )
}
