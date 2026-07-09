import { useEffect, useRef, useState } from 'react'
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  Image,
  ScrollView,
} from 'react-native'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { useApp } from '@/hooks/use-app'
import { formatMonthlyRent } from '@/shared/lib/format'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { DEFAULT_API_URL } from '@/shared/api/api-client'

interface ChatMessage {
  id: string
  sender: 'user' | 'assistant'
  text: string
  propertyCard?: {
    id: string
    title: string
    price: number
    image: string
    location: string
    landlordName?: string
    landlordPhone?: string
  }
  bookingRequest?: {
    apartmentId: string
    apartmentTitle: string
  }
}

const quickPrompts = [
  'Tìm căn hộ Vinhomes 2PN',
  'Quy trình thuê phòng?',
  'Tôi muốn đặt lịch xem nhà',
]

const getWebSocketUrl = (userId?: string, deviceId?: string): string => {
  const base = DEFAULT_API_URL.replace('/api/v1', '')
  const wsProtocol = base.startsWith('https') ? 'wss' : 'ws'
  const wsBase = base.replace(/^https?/, wsProtocol) + '/ws/ai-chats'

  const params = []
  if (userId) params.push(`userId=${encodeURIComponent(userId)}`)
  if (deviceId) params.push(`deviceId=${encodeURIComponent(deviceId)}`)

  const queryStr = params.length > 0 ? `?${params.join('&')}` : ''
  return `${wsBase}${queryStr}`
}

export function AssistantScreen(): React.ReactElement {
  const { user, authenticated } = useApp()
  const insets = useSafeAreaInsets()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [deviceId] = useState(
    () => 'mobile-device-' + Math.random().toString(36).substring(2, 15)
  )

  const flatListRef = useRef<FlatList>(null)
  const wsRef = useRef<WebSocket | null>(null)

  // Establish WebSocket connection
  useEffect(() => {
    const wsUrl = getWebSocketUrl(authenticated ? user.id : undefined, deviceId)
    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => {
      console.log('[AssistantScreen] WebSocket connected')
    }

    ws.onmessage = event => {
      try {
        const payload = JSON.parse(event.data)
        if (payload.event === 'typing') {
          setIsTyping(true)
        } else if (payload.event === 'message_chunk') {
          setIsTyping(false)
          setMessages(prev => {
            const copy = [...prev]
            const lastMsg = copy[copy.length - 1]
            if (
              lastMsg &&
              lastMsg.sender === 'assistant' &&
              lastMsg.id.startsWith('stream-')
            ) {
              lastMsg.text = payload.data.text
            } else {
              copy.push({
                id: 'stream-' + Date.now(),
                sender: 'assistant',
                text: payload.data.text,
              })
            }
            return copy
          })
        } else if (payload.event === 'message_complete') {
          setIsTyping(false)
          setMessages(prev => {
            const copy = [...prev]
            const lastMsgIndex = copy.findIndex(m => m.id.startsWith('stream-'))
            const finalMsg: ChatMessage = {
              id: 'msg-' + Date.now(),
              sender: 'assistant',
              text: payload.data.text,
              propertyCard: payload.data.metadata?.propertyCard,
            }
            if (lastMsgIndex !== -1) {
              copy[lastMsgIndex] = finalMsg
            } else {
              copy.push(finalMsg)
            }
            return copy
          })
        } else if (payload.event === 'thinking_failed') {
          setIsTyping(false)
          setMessages(prev => [
            ...prev,
            {
              id: 'error-' + Date.now(),
              sender: 'assistant',
              text: payload.data.error || 'Có lỗi xảy ra khi xử lý tin nhắn.',
            },
          ])
        }
      } catch (err) {
        console.warn('Failed to parse WebSocket message:', err)
      }
    }

    ws.onerror = e => {
      console.warn('WebSocket error:', e)
    }

    ws.onclose = () => {
      console.log('[AssistantScreen] WebSocket closed')
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [authenticated, user.id, deviceId])

  const handleSend = (textToSend: string): void => {
    if (!textToSend.trim()) return

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: textToSend,
    }

    setMessages(prev => [...prev, userMsg])
    setInputValue('')

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ event: 'send_message', data: { text: textToSend } })
      )
    } else {
      setTimeout(() => {
        setMessages(prev => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sender: 'assistant',
            text: 'Không thể kết nối đến Trợ lý AI. Vui lòng kiểm tra lại kết nối mạng.',
          },
        ])
      }, 500)
    }
  }

  useEffect(() => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true })
    }, 200)
  }, [messages, isTyping])

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5">
        <AppHeader title="Trợ lý AI" showBack={true} />
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 bg-transparent"
      >
        {/* Messages List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item.id}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 20,
            paddingBottom: 20,
            gap: 16,
          }}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            isTyping ? (
              <View className="flex-row justify-start mt-2">
                <View className="h-8 w-8 items-center justify-center rounded-full bg-primary-soft mr-2.5 mt-1">
                  <Ionicons name="sparkles" size={15} color="#C65A3A" />
                </View>
                <View className="max-w-[78%] bg-surface border border-border rounded-2xl rounded-tl-none px-4 py-3">
                  <Text className="font-body text-sm text-muted">
                    Trợ lý đang trả lời...
                  </Text>
                </View>
              </View>
            ) : null
          }
          renderItem={({ item }) => {
            const isUser = item.sender === 'user'
            return (
              <View
                className={`flex-row ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <View className="h-8 w-8 items-center justify-center rounded-full bg-primary-soft mr-2.5 mt-1">
                    <Ionicons name="sparkles" size={15} color="#C65A3A" />
                  </View>
                )}
                <View className="max-w-[78%] gap-2">
                  <View
                    className={`rounded-2xl px-4 py-3 ${
                      isUser
                        ? 'bg-primary rounded-tr-none'
                        : 'bg-surface border border-border rounded-tl-none'
                    }`}
                  >
                    <Text
                      className={`font-body text-sm leading-5 ${
                        isUser ? 'text-white' : 'text-fg'
                      }`}
                    >
                      {item.text}
                    </Text>
                  </View>

                  {/* Render Property Card Preview in Chat */}
                  {item.propertyCard && (
                    <Pressable
                      onPress={() =>
                        router.push(
                          `/properties/${item.propertyCard?.id}` as Href
                        )
                      }
                      className="bg-surface border border-border rounded-2xl overflow-hidden mt-1 active:opacity-90 shadow-sm"
                    >
                      <Image
                        source={{ uri: item.propertyCard.image }}
                        className="h-28 w-full"
                        resizeMode="cover"
                      />
                      <View className="p-3 gap-1">
                        <Text
                          numberOfLines={1}
                          className="font-display font-semibold text-xs text-fg"
                        >
                          {item.propertyCard.title}
                        </Text>
                        <Text className="font-body text-[10px] text-muted">
                          {item.propertyCard.location}
                        </Text>
                        {(item.propertyCard.landlordName ||
                          item.propertyCard.landlordPhone) && (
                          <Text className="font-body text-[9px] text-primary">
                            Chủ: {item.propertyCard.landlordName || 'Chưa rõ'}{' '}
                            {item.propertyCard.landlordPhone
                              ? `(${item.propertyCard.landlordPhone})`
                              : ''}
                          </Text>
                        )}
                        <Text className="font-bold text-xs text-primary mt-1">
                          {formatMonthlyRent(item.propertyCard.price)}
                        </Text>
                      </View>
                    </Pressable>
                  )}

                  {/* Render Interactive Booking Card in Chat */}
                  {item.bookingRequest && (
                    <BookingRequestCardMobile
                      request={item.bookingRequest}
                      onConfirm={(date, time) => {
                        const formattedMessage = `Đặt lịch xem căn hộ "${item.bookingRequest?.apartmentTitle || 'căn hộ'}" vào lúc ${time} ngày ${date}`
                        handleSend(formattedMessage)
                      }}
                    />
                  )}
                </View>
              </View>
            )
          }}
        />

        {/* Suggestion Chips */}
        <View className="px-5 py-2">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {quickPrompts.map(prompt => (
              <Pressable
                key={prompt}
                onPress={() => handleSend(prompt)}
                className="bg-surface border border-border rounded-full px-4 py-2 active:bg-surface-muted"
              >
                <Text className="font-semibold text-xs text-primary">
                  {prompt}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Input Bar */}
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          className="border-t border-border bg-surface px-5 pt-4 pb-4 flex-row items-center gap-3"
        >
          <TextInput
            className="flex-1 bg-surface-muted border border-border rounded-xl px-4 py-2.5 font-body text-sm text-fg"
            placeholder="Hỏi trợ lý AI..."
            value={inputValue}
            onChangeText={setInputValue}
            placeholderTextColor="#A49389"
            onSubmitEditing={() => handleSend(inputValue)}
          />
          <Pressable
            onPress={() => handleSend(inputValue)}
            disabled={!inputValue.trim()}
            className={`h-11 w-11 items-center justify-center rounded-xl ${
              inputValue.trim() ? 'bg-primary' : 'bg-surface-muted'
            }`}
          >
            <Ionicons
              name="send"
              size={18}
              color={inputValue.trim() ? '#FFFFFF' : '#A49389'}
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const getOffsetDateString = (offsetDays: number): string => {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  return `${day}/${month}/${year}`
}

interface BookingRequestCardMobileProps {
  request: {
    apartmentId: string
    apartmentTitle: string
  }
  onConfirm: (date: string, time: string) => void
}

function BookingRequestCardMobile({
  request,
  onConfirm,
}: BookingRequestCardMobileProps): React.ReactElement {
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [selectedTime, setSelectedTime] = useState<string>('')
  const [isSubmitted, setIsSubmitted] = useState(false)

  const dates = [
    { label: 'Hôm nay', value: getOffsetDateString(0) },
    { label: 'Ngày mai', value: getOffsetDateString(1) },
    { label: 'Ngày kia', value: getOffsetDateString(2) },
  ]

  const times = ['09:00', '10:30', '14:00', '15:30', '17:00']

  const handleSubmit = () => {
    if (selectedDate && selectedTime) {
      setIsSubmitted(true)
      onConfirm(selectedDate, selectedTime)
    }
  }

  return (
    <View className="bg-surface border border-border rounded-2xl p-4 mt-2 gap-3 max-w-[280px] shadow-sm">
      <View className="gap-1">
        <View className="flex-row items-center gap-1.5">
          <View className="h-2 w-2 rounded-full bg-primary" />
          <Text className="font-display font-semibold text-xs text-fg">
            Lên lịch xem căn hộ
          </Text>
        </View>
        <Text
          numberOfLines={1}
          className="font-body text-[10px] text-muted leading-relaxed"
        >
          {request.apartmentTitle}
        </Text>
      </View>

      {isSubmitted ? (
        <View className="items-center py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
          <Text className="font-body text-[10px] text-emerald-600 font-medium">
            ✓ Đã gửi yêu cầu đặt lịch hẹn
          </Text>
        </View>
      ) : (
        <>
          {/* Date Selector */}
          <View className="gap-1.5">
            <Text className="font-body text-[10px] text-muted">Chọn ngày:</Text>
            <View className="flex-row gap-1.5 flex-wrap">
              {dates.map(d => (
                <Pressable
                  key={d.value}
                  onPress={() => setSelectedDate(d.value)}
                  className={`px-2.5 py-1.5 rounded-lg border ${
                    selectedDate === d.value
                      ? 'bg-primary border-primary'
                      : 'bg-surface border-border active:bg-muted'
                  }`}
                >
                  <Text
                    className={`font-body text-[9px] ${
                      selectedDate === d.value
                        ? 'text-white font-medium'
                        : 'text-fg'
                    }`}
                  >
                    {d.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Time Selector */}
          <View className="gap-1.5">
            <Text className="font-body text-[10px] text-muted">Chọn giờ:</Text>
            <View className="flex-row gap-1.5 flex-wrap">
              {times.map(t => (
                <Pressable
                  key={t}
                  onPress={() => setSelectedTime(t)}
                  className={`px-2.5 py-1.5 rounded-lg border ${
                    selectedTime === t
                      ? 'bg-primary border-primary'
                      : 'bg-surface border-border active:bg-muted'
                  }`}
                >
                  <Text
                    className={`font-body text-[9px] ${
                      selectedTime === t ? 'text-white font-medium' : 'text-fg'
                    }`}
                  >
                    {t}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Submit Button */}
          <Pressable
            onPress={handleSubmit}
            disabled={!selectedDate || !selectedTime}
            className={`w-full py-2.5 rounded-xl items-center justify-center ${
              !selectedDate || !selectedTime
                ? 'bg-muted'
                : 'bg-primary active:opacity-90'
            }`}
          >
            <Text
              className={`font-display font-semibold text-[10px] ${
                !selectedDate || !selectedTime ? 'text-muted' : 'text-white'
              }`}
            >
              Xác nhận đặt lịch
            </Text>
          </Pressable>
        </>
      )}
    </View>
  )
}
