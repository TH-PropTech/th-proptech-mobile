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
  }
}

const quickPrompts = [
  'Gợi ý Vinhomes 2PN',
  'Quy trình thuê phòng?',
  'Blockchain giúp gì?',
]

export function AssistantScreen(): React.ReactElement {
  const { user } = useApp()
  const insets = useSafeAreaInsets()
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Xin chào ${user.fullName}! Tôi là trợ lý AI của TH PropTech. Bạn cần tìm căn hộ hay muốn tìm hiểu về quy trình giao dịch minh bạch tích hợp Blockchain của chúng tôi?`,
    },
  ])
  const [inputValue, setInputValue] = useState('')
  const flatListRef = useRef<FlatList>(null)

  const handleSend = (textToSend: string): void => {
    if (!textToSend.trim()) return

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: textToSend,
    }

    setMessages(prev => [...prev, userMsg])
    setInputValue('')

    // Simulate AI response
    setTimeout(() => {
      let aiMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'assistant',
        text: 'Xin lỗi, tôi chưa hiểu rõ câu hỏi của bạn. Bạn có thể chọn các gợi ý nhanh bên dưới hoặc hỏi về căn hộ Vinhomes, quy trình thuê, hay công nghệ Blockchain.',
      }

      const normalizedText = textToSend.toLowerCase()
      if (
        normalizedText.includes('vinhomes') ||
        normalizedText.includes('goi y vinhomes')
      ) {
        aiMsg = {
          id: `msg-${Date.now() + 1}`,
          sender: 'assistant',
          text: 'Đây là căn hộ Vinhomes Central Park 2 phòng ngủ tốt nhất hiện có trên hệ thống, đã được xác minh toàn diện và sẵn sàng đón khách:',
          propertyCard: {
            id: 'PROP-CAR-101',
            title: 'Căn hộ cao cấp Vinhomes Central Park 2PN',
            price: 18,
            image:
              'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80',
            location: 'Bình Thạnh, TP.HCM',
          },
        }
      } else if (
        normalizedText.includes('quy trinh') ||
        normalizedText.includes('thue phong')
      ) {
        aiMsg = {
          id: `msg-${Date.now() + 1}`,
          sender: 'assistant',
          text: 'Quy trình thuê căn hộ minh bạch trên TH PropTech:\n\n1. Chọn phòng & Định danh xác thực KYC (OCR).\n2. Tham quan phòng qua VR Tour 360° chân thực.\n3. Đặt cọc ký quỹ qua ngân hàng liên kết Techcombank.\n4. Ký số hợp đồng điện tử bằng chứng chỉ Fabric CA X.509 để kích hoạt thỏa thuận.',
        }
      } else if (
        normalizedText.includes('blockchain') ||
        normalizedText.includes('giup gi')
      ) {
        aiMsg = {
          id: `msg-${Date.now() + 1}`,
          sender: 'assistant',
          text: 'Hệ thống Hyperledger Fabric giúp băm mã hóa thông tin đặt cọc ký quỹ tại Techcombank, các điều khoản hợp đồng điện tử và biên lai thanh toán tiền nhà hàng tháng. Điều này đảm bảo toàn bộ nhật ký giao dịch là bất biến, không thể tẩy xóa hay sửa đổi đơn phương, triệt tiêu hoàn toàn rủi ro lừa đảo.',
        }
      }

      setMessages(prev => [...prev, aiMsg])
    }, 800)
  }

  useEffect(() => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true })
    }, 200)
  }, [messages])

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
            gap: 16,
          }}
          showsVerticalScrollIndicator={false}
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
                        <Text className="font-bold text-xs text-primary mt-1">
                          {formatMonthlyRent(item.propertyCard.price)}
                        </Text>
                      </View>
                    </Pressable>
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
