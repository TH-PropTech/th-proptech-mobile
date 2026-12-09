import React, { useEffect, useMemo, useRef, useState } from 'react'
import { isPastBookingSlot } from '@/shared/lib/booking-slots'
import {
  FlatList,
  Linking,
  Pressable,
  Text,
  TextInput,
  View,
  Image,
  ScrollView,
  useWindowDimensions,
} from 'react-native'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import {
  KeyboardComposer,
  KeyboardListSpacer,
} from '@/shared/ui/keyboard-composer'
import { TAB_BAR_HEIGHT } from '@/shared/config/tab-bar'
import { AppHeader } from '@/shared/ui/app-header'
import { formatMonthlyRent } from '@/shared/lib/format'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { apiClient, ApiClientError } from '@/shared/api/api-client'
import { AssistantMascot } from './assistant-mascot'
import { ChatText } from './chat-text'
import { getChatDeviceId } from './chat-device-id'
import {
  chatErrorFromCode,
  chatErrorFromStatus,
  type ChatErrorInfo,
} from './chat-errors'

interface ChatMessage {
  id: string
  sender: 'user' | 'assistant'
  text: string
  /** Set on an error bubble: the message to send again, when retrying can help. */
  retryText?: string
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
  legalCitations?: {
    title: string
    heading?: string
    url?: string
    issuer?: string
    /** ISO time the cited text was last taken from the source. */
    fetchedAt?: string
  }[]
}

/** dd/mm/yyyy of a citation's source time, or undefined when missing/invalid. */
function formatCitationDate(iso?: string): string | undefined {
  if (!iso) return undefined
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return undefined
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  return `${dd}/${mm}/${date.getFullYear()}`
}

const quickPrompts = [
  'Tìm căn hộ Vinhomes 2PN',
  'Quy trình thuê phòng?',
  'Tôi muốn đặt lịch xem nhà',
  'Luật thuê nhà quy định gì?',
]

const AVATAR_SIZE = 32

const GREETING =
  'Xin chào! Tôi là Trợ lý ảo TH-PropTech. Tôi có thể giúp gì cho bạn hôm nay? Bạn có thể nhờ tôi tìm kiếm căn hộ hoặc lên lịch đặt lịch hẹn xem phòng.'

type LegalCitation = NonNullable<ChatMessage['legalCitations']>[number]

type ChatMetadata = Pick<
  ChatMessage,
  'propertyCard' | 'propertyCards' | 'bookingRequest' | 'legalCitations'
>

interface HistoryChat {
  messages?: { role: string; content: string; metadata?: ChatMetadata }[]
}

function formatCardPrice(price: number): string {
  const inMillions = price >= 1_000 ? price / 1_000_000 : price
  return formatMonthlyRent(inMillions)
}

export function AssistantScreen(): React.ReactElement {
  const insets = useSafeAreaInsets()
  const { height: windowHeight } = useWindowDimensions()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  // The guest session id lives on the phone; a signed-in user is identified by the JWT the api client sends.
  const [deviceId, setDeviceId] = useState<string | null>(null)

  const flatListRef = useRef<FlatList>(null)
  const tabBarHeight = TAB_BAR_HEIGHT + insets.bottom

  useEffect(() => {
    let active = true
    void getChatDeviceId().then(id => {
      if (active) setDeviceId(id)
    })
    return () => {
      active = false
    }
  }, [])

  // Load chat history over HTTP once the device id is known
  useEffect(() => {
    if (!deviceId) return
    const greeting: ChatMessage = {
      id: 'greeting-' + Date.now(),
      sender: 'assistant',
      text: GREETING,
    }
    apiClient
      .get<HistoryChat>(
        `/ai-chats/history?${new URLSearchParams({ deviceId }).toString()}`
      )
      .then(chat => {
        const restored: ChatMessage[] = (chat.messages ?? [])
          .filter(m => m.role === 'user' || m.role === 'assistant')
          .map((m, i) => ({
            id: `hist-${i}`,
            sender: m.role as 'user' | 'assistant',
            text: m.content,
            ...m.metadata,
          }))
        setMessages(prev =>
          prev.length > 0 ? prev : restored.length > 0 ? restored : [greeting]
        )
      })
      .catch(() => setMessages(prev => (prev.length > 0 ? prev : [greeting])))
  }, [deviceId])

  const showChatError = (error: ChatErrorInfo, sentText: string): void => {
    setMessages(prev => [
      ...prev,
      {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        text: error.message,
        ...(error.retryable ? { retryText: sentText } : {}),
      },
    ])
  }

  const handleRetry = (messageId: string, retryText: string): void => {
    setMessages(prev => prev.filter(m => m.id !== messageId))
    void handleSend(retryText)
  }

  const handleSend = async (textToSend: string): Promise<void> => {
    if (!textToSend.trim() || isTyping || !deviceId) return

    setMessages(prev => [
      ...prev,
      { id: `msg-${Date.now()}`, sender: 'user', text: textToSend },
    ])
    setInputValue('')
    setIsTyping(true)

    try {
      const data = await apiClient.post<{
        text: string
        metadata?: ChatMetadata
        errorCode?: string
      }>('/ai-chats/messages', { text: textToSend, deviceId })
      const failure = chatErrorFromCode(data.errorCode)
      if (failure) {
        showChatError(failure, textToSend)
        return
      }
      setMessages(prev => [
        ...prev,
        {
          id: `msg-${Date.now()}`,
          sender: 'assistant',
          text: data.text,
          ...data.metadata,
        },
      ])
    } catch (err) {
      showChatError(
        chatErrorFromStatus(
          err instanceof ApiClientError ? err.status : undefined
        ),
        textToSend
      )
    } finally {
      setIsTyping(false)
    }
  }

  const handleClearHistory = () => {
    setShowClearConfirm(true)
  }

  const executeClearHistory = async () => {
    try {
      const queryParams = new URLSearchParams()
      if (deviceId) queryParams.append('deviceId', deviceId)

      await apiClient.delete(`/ai-chats/history?${queryParams.toString()}`)
      setMessages([
        { id: 'greeting-' + Date.now(), sender: 'assistant', text: GREETING },
      ])
    } catch (err) {
      console.error('Failed to clear chat history on mobile:', err)
      showChatError(
        {
          kind: 'upstream',
          message: 'Chưa xóa được lịch sử trò chuyện. Bạn thử lại sau nhé.',
          retryable: false,
        },
        ''
      )
    }
  }

  // Welcome state: only the greeting so far. Hero scales with screen height so small phones keep room for chat.
  const isWelcome = messages.length <= 1 && !isTyping
  const invertedMessages = useMemo(() => [...messages].reverse(), [messages])
  const heroSize = Math.round(Math.min(120, Math.max(72, windowHeight * 0.14)))

  useEffect(() => {
    setTimeout(() => {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true })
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
      <View className="flex-1 bg-transparent">
        {/* Messages List (inverted: index 0 is the newest, so the header sits at the bottom) */}
        <FlatList
          ref={flatListRef}
          inverted
          data={invertedMessages}
          keyExtractor={item => item.id}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 20,
            paddingBottom: 20,
            gap: 16,
          }}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            isWelcome ? (
              <View className="items-center pt-2">
                <AssistantMascot size={heroSize} isAnimated />
              </View>
            ) : null
          }
          ListHeaderComponent={
            <>
              <KeyboardListSpacer coveredHeight={tabBarHeight} />
              {isTyping ? (
                <View className="flex-row justify-start mt-2">
                  <View className="mr-2.5 mt-1">
                    <AssistantMascot headOnly size={AVATAR_SIZE} />
                  </View>
                  <View className="max-w-[78%] bg-surface border border-border rounded-2xl rounded-tl-none px-4 py-3">
                    <Text className="font-body text-sm text-muted">
                      Trợ lý đang trả lời...
                    </Text>
                  </View>
                </View>
              ) : null}
            </>
          }
          renderItem={({ item }) => {
            const isUser = item.sender === 'user'
            return (
              <View
                className={`flex-row ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <View className="mr-2.5 mt-1">
                    <AssistantMascot headOnly size={AVATAR_SIZE} />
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
                    {isUser ? (
                      <Text className="font-body text-sm leading-5 text-white">
                        {item.text}
                      </Text>
                    ) : (
                      <ChatText
                        text={item.text}
                        className="font-body text-sm leading-5 text-fg"
                      />
                    )}
                    {item.retryText ? (
                      <Pressable
                        onPress={() =>
                          handleRetry(item.id, item.retryText ?? '')
                        }
                        disabled={isTyping}
                        className="mt-2 self-start rounded-full border border-primary px-3 py-1 active:opacity-80"
                      >
                        <Text className="font-body text-xs font-medium text-primary">
                          Thử lại
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>

                  {/* Render Legal Citation Chips in Chat */}
                  {item.legalCitations && item.legalCitations.length > 0 && (
                    <View className="flex-row flex-wrap gap-1.5">
                      {item.legalCitations.map(
                        (citation: LegalCitation, idx: number) => {
                          const updated = formatCitationDate(citation.fetchedAt)
                          const detail = [
                            citation.issuer,
                            updated ? `cập nhật ${updated}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')
                          const label = `Nguồn: ${citation.title}${citation.heading ? ` · ${citation.heading}` : ''}${detail ? ` (${detail})` : ''}`
                          const isHttpUrl =
                            !!citation.url && /^https?:\/\//i.test(citation.url)
                          return isHttpUrl ? (
                            <Pressable
                              key={`${citation.title}-${idx}`}
                              onPress={() => {
                                Linking.openURL(citation.url ?? '').catch(
                                  () => undefined
                                )
                              }}
                              className="bg-primary-soft border border-primary/30 px-2.5 py-1 rounded-full active:opacity-80"
                            >
                              <Text className="font-body text-[10px] font-medium text-primary">
                                {label}
                              </Text>
                            </Pressable>
                          ) : (
                            <View
                              key={`${citation.title}-${idx}`}
                              className="bg-primary-soft border border-primary/30 px-2.5 py-1 rounded-full"
                            >
                              <Text className="font-body text-[10px] font-medium text-primary">
                                {label}
                              </Text>
                            </View>
                          )
                        }
                      )}
                    </View>
                  )}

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
                            {card.landlordName && (
                              <Text className="font-body text-[9px] text-primary">
                                Chủ: {card.landlordName}
                              </Text>
                            )}
                            <View className="flex-row items-center justify-between mt-2 pt-1 border-t border-border/30">
                              <Text className="font-bold text-xs text-primary">
                                {formatCardPrice(card.price)}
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
                          {item.propertyCard.landlordName && (
                            <Text className="font-body text-[9px] text-primary">
                              Chủ: {item.propertyCard.landlordName}
                            </Text>
                          )}
                          <Text className="font-bold text-xs text-primary mt-1">
                            {formatCardPrice(item.propertyCard.price)}
                          </Text>
                        </View>
                      </Pressable>
                    )
                  )}

                  {/* Render Interactive Booking Card in Chat */}
                  {item.bookingRequest && (
                    <BookingRequestCardMobile
                      request={item.bookingRequest}
                      onConfirm={({ date, time, method, fullName, phone }) => {
                        const methodText =
                          method === 'video'
                            ? ' [Video Call]'
                            : ' [Xem trực tiếp]'
                        const contactParts: string[] = []
                        if (fullName) contactParts.push(`Khách: ${fullName}`)
                        if (phone) contactParts.push(`SĐT: ${phone}`)
                        const contactText =
                          contactParts.length > 0
                            ? ` - ${contactParts.join(', ')}`
                            : ''
                        const formattedMessage = `Đặt lịch xem căn hộ "${item.bookingRequest?.apartmentTitle || 'căn hộ'}" vào lúc ${time} ngày ${date}${methodText}${contactText}`
                        handleSend(formattedMessage)
                      }}
                    />
                  )}
                </View>
              </View>
            )
          }}
        />

        <KeyboardComposer
          closedPadding={Math.max(insets.bottom, 16)}
          coveredHeight={tabBarHeight}
          className="border-t border-border bg-surface"
        >
          {/* Suggestion Chips */}
          <View className="py-2">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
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
          <View className="px-5 pt-4 pb-4 flex-row items-center gap-3">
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
        </KeyboardComposer>
      </View>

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

interface BookingConfirmPayload {
  date: string
  time: string
  method: 'onsite' | 'video'
  fullName?: string | null | undefined
  phone?: string | null | undefined
}

interface BookingRequestCardMobileProps {
  request: {
    apartmentId: string
    apartmentTitle: string
  }
  onConfirm: (payload: BookingConfirmPayload) => void
}

function BookingRequestCardMobile({
  request,
  onConfirm,
}: BookingRequestCardMobileProps): React.ReactElement {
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

  const [selectedMethod, setSelectedMethod] = useState<'onsite' | 'video'>(
    'onsite'
  )
  const [selectedDate, setSelectedDate] = useState<string>(
    () => dates[0]?.value || ''
  )
  const [pickedTime, setSelectedTime] = useState<string>('')
  // Khung giờ đã qua (chỉ xảy ra với "Hôm nay") coi như chưa chọn; Backend cũng chặn.
  const selectedTime =
    pickedTime && !isPastBookingSlot(selectedDate, pickedTime) ? pickedTime : ''
  const [fullName, setFullName] = useState<string>('')
  const [phone, setPhone] = useState<string>('')
  const [isSubmitted, setIsSubmitted] = useState(false)

  const times = ['09:00', '10:30', '14:00', '15:30', '17:00']

  const isValidPhone = (p: string) => {
    const cleaned = p.replace(/\D/g, '')
    return /^0\d{9}$/.test(cleaned)
  }

  const isPhoneValid = phone.trim() === '' || isValidPhone(phone.trim())

  const handleSubmit = () => {
    if (selectedDate && selectedTime) {
      if (phone.trim() && !isValidPhone(phone.trim())) {
        return
      }
      setIsSubmitted(true)
      onConfirm({
        date: selectedDate,
        time: selectedTime,
        method: selectedMethod,
        fullName: fullName.trim() || undefined,
        phone: phone.trim() || undefined,
      })
    }
  }

  if (isSubmitted) {
    return (
      <View className="bg-surface border border-border rounded-2xl overflow-hidden mt-2 max-w-[280px] shadow-sm">
        {/* Ticket Header Ribbon */}
        <View className="bg-surface-muted px-3.5 py-2.5 border-b border-border flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <View className="h-5 w-5 rounded-full bg-success-soft items-center justify-center">
              <Ionicons name="checkmark-circle" size={14} color="#6B8E4E" />
            </View>
            <Text className="font-display font-bold text-[11px] text-fg">
              Phiếu hẹn xem phòng
            </Text>
          </View>
          <View className="bg-success-soft border border-success/30 px-2 py-0.5 rounded-full flex-row items-center gap-1">
            <View className="h-1.5 w-1.5 rounded-full bg-success" />
            <Text className="font-body text-[9px] font-semibold text-success">
              Chờ xác nhận
            </Text>
          </View>
        </View>

        {/* Ticket Body */}
        <View className="p-3.5 gap-3">
          <View>
            <Text className="font-body text-[9px] uppercase font-semibold text-subtle">
              Căn hộ
            </Text>
            <Text
              numberOfLines={1}
              className="font-display font-bold text-xs text-fg mt-0.5"
            >
              {request.apartmentTitle}
            </Text>
          </View>

          <View className="bg-surface-muted p-2.5 rounded-xl border border-border flex-row justify-between">
            <View className="gap-0.5">
              <View className="flex-row items-center gap-1">
                <Ionicons name="calendar-outline" size={10} color="#7A6A61" />
                <Text className="font-body text-[9px] text-muted">
                  Thời gian
                </Text>
              </View>
              <Text className="font-display font-bold text-[11px] text-fg">
                {selectedTime} • {selectedDate.slice(0, 5)}
              </Text>
            </View>
            <View className="gap-0.5">
              <View className="flex-row items-center gap-1">
                <Ionicons
                  name={
                    selectedMethod === 'video'
                      ? 'videocam-outline'
                      : 'business-outline'
                  }
                  size={10}
                  color="#C65A3A"
                />
                <Text className="font-body text-[9px] text-muted">
                  Hình thức
                </Text>
              </View>
              <Text className="font-display font-bold text-[11px] text-fg">
                {selectedMethod === 'video' ? 'Video Call' : 'Xem trực tiếp'}
              </Text>
            </View>
          </View>

          {(fullName.trim() || phone.trim()) && (
            <View className="flex-row items-center justify-between pt-2 border-t border-dashed border-border">
              <View className="flex-row items-center gap-1">
                <Ionicons name="person-outline" size={12} color="#A49389" />
                <Text className="font-body text-[10px] text-muted font-medium">
                  {fullName.trim() || 'Khách xem'}
                </Text>
              </View>
              {phone.trim() && (
                <View className="flex-row items-center gap-1">
                  <Ionicons name="call-outline" size={10} color="#A49389" />
                  <Text className="font-body font-semibold text-[10px] text-fg">
                    {phone.trim()}
                  </Text>
                </View>
              )}
            </View>
          )}

          <Text className="font-body text-[9px] text-center text-muted italic">
            Chủ nhà sẽ liên hệ trước giờ hẹn để xác nhận với bạn.
          </Text>
        </View>
      </View>
    )
  }

  return (
    <View className="bg-surface border border-border rounded-2xl overflow-hidden mt-2 max-w-[280px] shadow-sm">
      {/* Header */}
      <View className="px-3.5 py-2.5 bg-surface-muted border-b border-border flex-row items-center gap-2">
        <View className="h-6 w-6 rounded-lg bg-primary-soft items-center justify-center">
          <Ionicons name="calendar-outline" size={14} color="#C65A3A" />
        </View>
        <View className="flex-1">
          <Text className="font-display font-bold text-xs text-fg">
            Lên lịch xem phòng
          </Text>
          <Text
            numberOfLines={1}
            className="font-body text-[10px] text-muted font-medium"
          >
            {request.apartmentTitle}
          </Text>
        </View>
      </View>

      <View className="p-3.5 gap-3">
        {/* Method Switcher - Segmented Control */}
        <View className="gap-1">
          <Text className="font-body font-semibold text-[10px] text-muted">
            Hình thức xem phòng
          </Text>
          <View className="flex-row bg-surface-muted p-1 rounded-xl gap-1">
            <Pressable
              onPress={() => setSelectedMethod('onsite')}
              className={`flex-1 py-1.5 rounded-lg flex-row items-center justify-center gap-1 ${
                selectedMethod === 'onsite'
                  ? 'bg-surface shadow-sm'
                  : 'bg-transparent'
              }`}
            >
              <Ionicons
                name="business-outline"
                size={12}
                color={selectedMethod === 'onsite' ? '#C65A3A' : '#7A6A61'}
              />
              <Text
                className={`font-body text-[10px] ${
                  selectedMethod === 'onsite'
                    ? 'text-primary font-bold'
                    : 'text-muted font-medium'
                }`}
              >
                Xem trực tiếp
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setSelectedMethod('video')}
              className={`flex-1 py-1.5 rounded-lg flex-row items-center justify-center gap-1 ${
                selectedMethod === 'video'
                  ? 'bg-surface shadow-sm'
                  : 'bg-transparent'
              }`}
            >
              <Ionicons
                name="videocam-outline"
                size={12}
                color={selectedMethod === 'video' ? '#C65A3A' : '#7A6A61'}
              />
              <Text
                className={`font-body text-[10px] ${
                  selectedMethod === 'video'
                    ? 'text-primary font-bold'
                    : 'text-muted font-medium'
                }`}
              >
                Video Call
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Date Selector */}
        <View className="gap-1">
          <Text className="font-body font-semibold text-[10px] text-muted">
            Chọn ngày
          </Text>
          <View className="flex-row gap-1.5">
            {dates.map(d => {
              const isSelected = selectedDate === d.value
              return (
                <Pressable
                  key={d.value}
                  onPress={() => setSelectedDate(d.value)}
                  className={`flex-1 py-1.5 px-1 rounded-xl border items-center ${
                    isSelected
                      ? 'bg-primary-soft border-primary'
                      : 'bg-surface-muted border-border active:bg-surface'
                  }`}
                >
                  <Text
                    className={`font-body text-[10px] ${
                      isSelected
                        ? 'text-primary font-bold'
                        : 'text-fg font-medium'
                    }`}
                  >
                    {d.label}
                  </Text>
                  <Text
                    className={`font-body text-[9px] mt-0.5 ${
                      isSelected ? 'text-primary' : 'text-muted'
                    }`}
                  >
                    {d.shortDate}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </View>

        {/* Time Selector */}
        <View className="gap-1">
          <Text className="font-body font-semibold text-[10px] text-muted">
            Chọn giờ
          </Text>
          <View className="flex-row gap-1.5 flex-wrap">
            {times.map(t => {
              const isSelected = selectedTime === t
              const isPast = isPastBookingSlot(selectedDate, t)
              return (
                <Pressable
                  key={t}
                  onPress={() => setSelectedTime(t)}
                  disabled={isPast}
                  accessibilityState={{
                    selected: isSelected,
                    disabled: isPast,
                  }}
                  style={isPast ? { opacity: 0.4 } : undefined}
                  className={`px-2.5 py-1 rounded-lg border ${
                    isSelected
                      ? 'bg-primary border-primary'
                      : 'bg-surface-muted border-border active:bg-surface'
                  }`}
                >
                  <Text
                    className={`font-body text-[10px] ${
                      isSelected
                        ? 'text-white font-bold'
                        : 'text-fg font-medium'
                    }`}
                  >
                    {t}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </View>

        {/* Contact Inputs */}
        <View className="gap-1.5 pt-2 border-t border-border">
          <Text className="font-body font-semibold text-[10px] text-muted">
            Thông tin người xem
          </Text>
          <View className="gap-1.5">
            <View className="flex-row items-center gap-2 bg-surface-muted border border-border rounded-xl px-2.5 py-1.5">
              <Ionicons name="person-outline" size={12} color="#A49389" />
              <TextInput
                placeholder="Họ và tên (tùy chọn)"
                placeholderTextColor="#A49389"
                value={fullName}
                onChangeText={setFullName}
                className="flex-1 font-body text-[11px] text-fg p-0"
              />
            </View>

            <View
              className={`flex-row items-center gap-2 bg-surface-muted border rounded-xl px-2.5 py-1.5 ${
                !isPhoneValid ? 'border-danger' : 'border-border'
              }`}
            >
              <Ionicons name="call-outline" size={12} color="#A49389" />
              <TextInput
                placeholder="Số điện thoại liên hệ"
                placeholderTextColor="#A49389"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                className="flex-1 font-body text-[11px] text-fg p-0"
              />
            </View>
            {!isPhoneValid && (
              <Text className="font-body text-[9px] text-danger font-medium px-1">
                Số điện thoại phải gồm 10 chữ số (bắt đầu bằng 0)
              </Text>
            )}
          </View>
        </View>

        {/* Submit Button */}
        <Pressable
          onPress={handleSubmit}
          disabled={!selectedDate || !selectedTime || !isPhoneValid}
          className={`w-full py-2.5 rounded-xl items-center justify-center flex-row gap-1.5 shadow-sm ${
            !selectedDate || !selectedTime || !isPhoneValid
              ? 'bg-border opacity-50'
              : 'bg-primary active:opacity-90'
          }`}
        >
          <Text
            className={`font-display font-semibold text-xs ${
              !selectedDate || !selectedTime || !isPhoneValid
                ? 'text-muted'
                : 'text-white'
            }`}
          >
            Xác nhận lịch xem
          </Text>
          {selectedDate && selectedTime && isPhoneValid && (
            <Ionicons name="arrow-forward" size={12} color="#FFFFFF" />
          )}
        </Pressable>
      </View>
    </View>
  )
}
