import React, { useEffect, useRef, useState } from 'react'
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
import { DEFAULT_API_URL, apiClient } from '@/shared/api/api-client'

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
  propertyCards?: {
    id: string
    title: string
    price: number
    image: string
    location: string
    landlordName?: string
    landlordPhone?: string
  }[]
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
  const [showClearConfirm, setShowClearConfirm] = useState(false)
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
              propertyCards: payload.data.metadata?.propertyCards,
              bookingRequest: payload.data.metadata?.bookingRequest,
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

  const handleClearHistory = () => {
    setShowClearConfirm(true)
  }

  const executeClearHistory = async () => {
    const userId = authenticated ? user.id : undefined
    try {
      const queryParams = new URLSearchParams()
      if (userId) queryParams.append('userId', userId)
      if (deviceId) queryParams.append('deviceId', deviceId)

      await apiClient.delete(`/ai-chats/history?${queryParams.toString()}`)
      setMessages([])
    } catch (err) {
      console.error('Failed to clear chat history on mobile:', err)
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
        <AppHeader
          title="Trợ lý AI"
          showBack={true}
          showLogo={true}
          showOnlineDot={true}
          showDelete={messages.length > 0}
          onDeletePress={handleClearHistory}
        />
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
                  {/* Render Property Cards Carousel in Chat */}
                  {item.propertyCards && item.propertyCards.length > 0 ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ paddingRight: 16 }}
                      className="mt-2"
                    >
                      {(item as ChatMessage).propertyCards?.map((card, idx) => (
                        <View
                          key={card.id || idx}
                          className="bg-surface border border-border rounded-2xl overflow-hidden w-60 mr-3 shadow-sm"
                        >
                          <Pressable
                            onPress={() =>
                              router.push(`/properties/${card.id}` as Href)
                            }
                          >
                            <Image
                              source={{ uri: card.image }}
                              className="h-28 w-full"
                              resizeMode="cover"
                            />
                          </Pressable>
                          <View className="p-3 gap-1">
                            <Text
                              numberOfLines={1}
                              className="font-display font-semibold text-xs text-fg"
                            >
                              {card.title}
                            </Text>
                            <Text className="font-body text-[10px] text-muted">
                              {card.location}
                            </Text>
                            {(card.landlordName || card.landlordPhone) && (
                              <Text className="font-body text-[9px] text-primary">
                                Chủ: {card.landlordName || 'Chưa rõ'}{' '}
                                {card.landlordPhone
                                  ? `(${card.landlordPhone})`
                                  : ''}
                              </Text>
                            )}
                            <View className="flex-row items-center justify-between mt-2 pt-1 border-t border-border/30">
                              <Text className="font-bold text-xs text-primary">
                                {formatMonthlyRent(card.price)}
                              </Text>
                              <View className="flex-row gap-1.5">
                                <Pressable
                                  onPress={() =>
                                    router.push(
                                      `/properties/${card.id}` as Href
                                    )
                                  }
                                  className="bg-primary px-2.5 py-1.5 rounded-md"
                                >
                                  <Text className="text-[9px] text-white font-medium">
                                    Chi tiết
                                  </Text>
                                </Pressable>
                                <Pressable
                                  onPress={() =>
                                    handleSend(
                                      `Đặt lịch xem căn hộ "${card.title}"`
                                    )
                                  }
                                  className="border border-primary px-2 py-1 rounded-md"
                                >
                                  <Text className="text-[9px] text-primary font-medium">
                                    Đặt lịch
                                  </Text>
                                </Pressable>
                              </View>
                            </View>
                          </View>
                        </View>
                      ))}
                    </ScrollView>
                  ) : (
                    item.propertyCard && (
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
                    )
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

      {/* Custom Confirmation Modal Overlay */}
      {showClearConfirm && (
        <View className="absolute inset-0 z-50 items-center justify-center bg-black/40 p-6">
          <View className="bg-surface border border-border rounded-2xl shadow-xl p-5 w-full max-w-[280px] gap-4">
            <View className="items-center gap-1.5">
              <Text className="font-display font-semibold text-sm text-fg">
                Xóa lịch sử chat
              </Text>
              <Text className="font-body text-xs text-muted text-center leading-relaxed">
                Bạn có chắc chắn muốn xóa toàn bộ lịch sử trò chuyện? Hành động
                này không thể hoàn tác.
              </Text>
            </View>
            <View className="flex-row gap-2.5">
              <Pressable
                onPress={() => setShowClearConfirm(false)}
                className="flex-1 py-2 bg-surface border border-border rounded-xl items-center justify-center active:bg-muted"
              >
                <Text className="font-body text-xs font-medium text-fg">
                  Hủy
                </Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  setShowClearConfirm(false)
                  await executeClearHistory()
                }}
                className="flex-1 py-2 bg-primary rounded-xl items-center justify-center active:opacity-90"
              >
                <Text className="font-body text-xs font-medium text-white">
                  Xóa sạch
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </Screen>
  )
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
  const [selectedMethod, setSelectedMethod] = useState<'onsite' | 'video'>(
    'onsite'
  )
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [selectedTime, setSelectedTime] = useState<string>('')
  const [isSubmitted, setIsSubmitted] = useState(false)

  const dates = React.useMemo(() => {
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(today.getDate() + 1)
    const dayAfter = new Date(today)
    dayAfter.setDate(today.getDate() + 2)

    const formatDate = (d: Date) => {
      const day = String(d.getDate()).padStart(2, '0')
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const year = d.getFullYear()
      return `${day}/${month}/${year}`
    }

    const formatShort = (d: Date) => {
      const day = String(d.getDate()).padStart(2, '0')
      const month = String(d.getMonth() + 1).padStart(2, '0')
      return `${day}/${month}`
    }

    return [
      {
        label: 'Hôm nay',
        shortDate: formatShort(today),
        value: formatDate(today),
      },
      {
        label: 'Ngày mai',
        shortDate: formatShort(tomorrow),
        value: formatDate(tomorrow),
      },
      {
        label: 'Ngày kia',
        shortDate: formatShort(dayAfter),
        value: formatDate(dayAfter),
      },
    ]
  }, [])

  const times = ['09:00', '10:30', '14:00', '15:30', '17:00']

  const handleSubmit = () => {
    if (selectedDate && selectedTime) {
      setIsSubmitted(true)
      const methodText =
        selectedMethod === 'video' ? ' [Video Call]' : ' [Xem trực tiếp]'
      onConfirm(selectedDate, selectedTime + methodText)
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
        <View className="items-center py-2.5 px-3 bg-surface-muted border border-primary/30 rounded-xl gap-1">
          <View className="flex-row items-center gap-1">
            <Ionicons name="checkmark-circle" size={14} color="#C65A3A" />
            <Text className="font-body text-[11px] text-primary font-semibold">
              Đã gửi yêu cầu đặt lịch xem phòng
            </Text>
          </View>
          <Text className="font-body text-[10px] text-fg font-medium">
            {selectedDate} lúc {selectedTime} (
            {selectedMethod === 'video' ? 'Video Call' : 'Trực tiếp'})
          </Text>
        </View>
      ) : (
        <>
          {/* Method Selector */}
          <View className="gap-1.5">
            <Text className="font-body text-[10px] text-muted">
              Hình thức xem phòng:
            </Text>
            <View className="flex-row gap-1.5">
              <Pressable
                onPress={() => setSelectedMethod('onsite')}
                className={`flex-1 py-1.5 rounded-lg border flex-row items-center justify-center gap-1 ${
                  selectedMethod === 'onsite'
                    ? 'bg-primary/10 border-primary'
                    : 'bg-surface border-border'
                }`}
              >
                <Ionicons
                  name="business-outline"
                  size={12}
                  color={selectedMethod === 'onsite' ? '#C65A3A' : '#7A6A61'}
                />
                <Text
                  className={`font-body text-[9px] ${
                    selectedMethod === 'onsite'
                      ? 'text-primary font-semibold'
                      : 'text-muted'
                  }`}
                >
                  Xem trực tiếp
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setSelectedMethod('video')}
                className={`flex-1 py-1.5 rounded-lg border flex-row items-center justify-center gap-1 ${
                  selectedMethod === 'video'
                    ? 'bg-primary/10 border-primary'
                    : 'bg-surface border-border'
                }`}
              >
                <Ionicons
                  name="videocam-outline"
                  size={12}
                  color={selectedMethod === 'video' ? '#C65A3A' : '#7A6A61'}
                />
                <Text
                  className={`font-body text-[9px] ${
                    selectedMethod === 'video'
                      ? 'text-primary font-semibold'
                      : 'text-muted'
                  }`}
                >
                  Video Call
                </Text>
              </Pressable>
            </View>
          </View>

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
                      : 'bg-surface border-border active:bg-surface-muted'
                  }`}
                >
                  <Text
                    className={`font-body text-[9px] ${
                      selectedDate === d.value
                        ? 'text-white font-medium'
                        : 'text-fg'
                    }`}
                  >
                    {d.label} ({d.shortDate})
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
                      : 'bg-surface border-border active:bg-surface-muted'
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
                ? 'bg-border'
                : 'bg-primary active:opacity-90'
            }`}
          >
            <Text
              className={`font-display font-semibold text-[10px] ${
                !selectedDate || !selectedTime ? 'text-muted' : 'text-white'
              }`}
            >
              Xác nhận đặt lịch xem phòng
            </Text>
          </Pressable>
        </>
      )}
    </View>
  )
}
