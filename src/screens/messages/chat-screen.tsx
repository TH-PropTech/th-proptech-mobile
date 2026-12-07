import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useApp } from '@/hooks/use-app'
import { setActiveConversation } from '@/features/direct-messaging/active-conversation'
import { useChatThread } from '@/features/direct-messaging/use-chat-thread'
import { themeColors } from '@/shared/config/theme'
import { AppHeader } from '@/shared/ui/app-header'
import { Screen } from '@/shared/ui/screen'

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
}: {
  conversationId: string
  title?: string | undefined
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
  const listRef = useRef<FlatList>(null)
  // Android edge-to-edge không tự co cửa sổ khi bàn phím mở: tự chừa đúng chiều cao bàn phím.
  const [keyboardHeight, setKeyboardHeight] = useState(0)
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', event =>
      setKeyboardHeight(event.endCoordinates.height)
    )
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardHeight(0)
    )
    return (): void => {
      show.remove()
      hide.remove()
    }
  }, [])

  // Item cao không đều: scrollToEnd ngay lúc đo có thể hụt, nên cuộn lại ở frame kế tiếp.
  const scrollToLatest = (): void => {
    listRef.current?.scrollToEnd({ animated: false })
    requestAnimationFrame(() =>
      listRef.current?.scrollToEnd({ animated: false })
    )
  }

  const handleSend = (): void => {
    if (!text.trim()) return
    send(text)
    setText('')
  }

  return (
    <Screen scroll={false} padded={false}>
      <AppHeader title={title || 'Trò chuyện'} showBack />
      <View className="flex-1" style={{ paddingBottom: keyboardHeight }}>
        {loading ? (
          <ActivityIndicator className="mt-6" color={themeColors.primary} />
        ) : null}
        <FlatList
          ref={listRef}
          className="flex-1 bg-surface-muted"
          contentContainerClassName="gap-2 p-3"
          data={messages}
          keyExtractor={item => item.clientMessageId}
          onContentSizeChange={scrollToLatest}
          onLayout={scrollToLatest}
          ListEmptyComponent={
            loading ? null : (
              <Text className="py-8 text-center text-xs text-muted">
                Chưa có tin nhắn. Hãy gửi lời chào.
              </Text>
            )
          }
          renderItem={({ item }) => {
            const mine = item.senderId === currentUserId
            const isFailed = failed.has(item.clientMessageId)
            return (
              <View className={mine ? 'items-end' : 'items-start'}>
                <View
                  className={`max-w-[80%] rounded-2xl px-3 py-2 ${
                    mine ? 'bg-primary' : 'border border-border bg-surface'
                  } ${pending.has(item.clientMessageId) ? 'opacity-60' : ''}`}
                >
                  <Text className={mine ? 'text-white' : 'text-fg'}>
                    {item.content}
                  </Text>
                </View>
                <Text className="mt-0.5 text-[11px] text-muted">
                  {formatTime(item.createdAt)}
                </Text>
                {isFailed ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => retry(item.clientMessageId)}
                  >
                    <Text className="mt-0.5 text-[11px] font-semibold text-danger">
                      Gửi lỗi, chạm để thử lại
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            )
          }}
        />
        <View className="flex-row items-center gap-2 border-t border-border bg-surface p-2">
          <TextInput
            accessibilityLabel="Nội dung tin nhắn"
            value={text}
            onChangeText={setText}
            maxLength={2000}
            placeholder="Nhập tin nhắn..."
            placeholderTextColor={themeColors.muted}
            className="min-h-11 flex-1 rounded-xl border border-border bg-surface px-3 text-fg"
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
      </View>
    </Screen>
  )
}
