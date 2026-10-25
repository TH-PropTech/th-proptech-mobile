import React from 'react'
import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  Image,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { KeyboardSafeView } from '@/shared/ui/keyboard-safe-view'

interface LandlordChatModalProps {
  visible: boolean
  onClose: () => void
  chatMessages: { sender: 'user' | 'landlord'; text: string }[]
  inputText: string
  setInputText: (text: string) => void
  onSendMessage: () => void
  landlord?:
    | {
        id: string
        fullName: string
        email: string
        phone: string
        avatar: string
        kycStatus: string
      }
    | null
    | undefined
}

export function LandlordChatModal({
  visible,
  onClose,
  chatMessages,
  inputText,
  setInputText,
  onSendMessage,
  landlord,
}: LandlordChatModalProps): React.ReactElement {
  const landlordName = landlord?.fullName || 'Chủ nhà'
  const landlordAvatar =
    landlord?.avatar ||
    'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e'

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <KeyboardSafeView className="flex-1 bg-black/60 justify-end">
        <View className="bg-surface rounded-t-3xl h-[60%] flex-col">
          {/* Header */}
          <View className="bg-primary px-5 py-4 flex-row justify-between items-center rounded-t-3xl">
            <View className="flex-row items-center gap-3">
              <Image
                source={{ uri: landlordAvatar }}
                className="w-10 h-10 rounded-full border border-white/20"
              />
              <View>
                <Text className="font-display font-bold text-sm text-white">
                  {landlordName}
                </Text>
                <Text className="font-body text-[10px] text-white/80">
                  Phản hồi trong vài phút
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              className="h-8 w-8 items-center justify-center rounded-full bg-white/20"
            >
              <Ionicons name="close" size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Messages */}
          <ScrollView
            className="flex-1 bg-surface-muted/30 p-4"
            contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
          >
            {chatMessages.length === 0 ? (
              <Text className="text-[10px] text-muted text-center py-12">
                Bắt đầu cuộc trò chuyện với chủ nhà căn hộ.
              </Text>
            ) : (
              chatMessages.map((msg, idx) => (
                <View
                  key={idx}
                  className={`flex-row ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <View
                    className={`max-w-[80%] rounded-2xl p-3 ${
                      msg.sender === 'user'
                        ? 'bg-primary rounded-br-none'
                        : 'bg-surface border border-border rounded-bl-none'
                    }`}
                  >
                    <Text
                      className={`font-body text-xs ${msg.sender === 'user' ? 'text-white' : 'text-fg'}`}
                    >
                      {msg.text}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </ScrollView>

          {/* Input Form */}
          <View className="border-t border-border p-3 flex-row gap-2 items-center bg-surface">
            <TextInput
              placeholder="Nhập tin nhắn..."
              value={inputText}
              onChangeText={setInputText}
              className="flex-1 bg-surface-muted/50 border border-border rounded-xl px-4 py-2 text-xs text-fg"
            />
            <Pressable
              onPress={onSendMessage}
              className="bg-primary rounded-xl px-4 py-2.5 active:scale-95"
            >
              <Text className="font-display font-bold text-xs text-white">
                Gửi
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardSafeView>
    </Modal>
  )
}
