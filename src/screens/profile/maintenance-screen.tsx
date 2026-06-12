import { useState } from 'react'
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { Button } from '@/shared/ui/button'

interface Ticket {
  id: string
  title: string
  description: string
  status: 'pending' | 'processing' | 'completed'
  createdAt: string
  cost?: number
}

export function MaintenanceScreen(): React.ReactElement {
  const [tickets, setTickets] = useState<Ticket[]>([
    {
      id: 'TCK-001',
      title: 'Hỏng vòi nước nhà tắm',
      description: 'Vòi hoa sen bị rò rỉ nước liên tục gây lãng phí.',
      status: 'completed',
      createdAt: '08/06/2026',
      cost: 250000,
    },
  ])

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')

  const handleCreateTicket = (): void => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Lỗi', 'Vui lòng điền đầy đủ tiêu đề và mô tả sự cố.')
      return
    }

    const newTicket: Ticket = {
      id: `TCK-${Date.now()}`,
      title,
      description,
      status: 'pending',
      createdAt: 'Hôm nay',
    }

    setTickets(prev => [newTicket, ...prev])
    setTitle('')
    setDescription('')
    Alert.alert('Thành công', 'Yêu cầu bảo trì đã được gửi đi.')
  }

  return (
    <Screen scroll={false} padded={false}>
      {/* Header */}
      <View className="flex-row items-center px-5 py-4 border-b border-border bg-surface">
        <Pressable
          onPress={() => router.back()}
          className="h-8 w-8 items-center justify-center rounded-full border border-border bg-white mr-3"
        >
          <Ionicons name="arrow-back" size={18} color="#C65A3A" />
        </Pressable>
        <Text className="font-display font-bold text-lg text-fg">
          Báo cáo sự cố & Bảo trì
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        className="flex-1"
      >
        <View className="gap-6">
          {/* Form Create Ticket */}
          <View className="bg-white border border-border rounded-3xl p-5 gap-4">
            <Text className="font-display font-bold text-sm text-fg">
              Báo sự cố thiết bị mới
            </Text>

            <View className="gap-3">
              <View className="gap-1">
                <Text className="font-body text-[10px] text-muted">
                  Tiêu đề lỗi
                </Text>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Ví dụ: Rò rỉ ống nước, chập điện..."
                  className="border border-border rounded-xl px-4 py-2.5 text-xs text-fg bg-surface-muted/20"
                />
              </View>

              <View className="gap-1">
                <Text className="font-body text-[10px] text-muted">
                  Mô tả chi tiết
                </Text>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Mô tả cụ thể vị trí và tình trạng thiết bị hư hỏng..."
                  className="border border-border rounded-xl px-4 py-2.5 text-xs text-fg bg-surface-muted/20"
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View className="gap-1">
                <Text className="font-body text-[10px] text-muted">
                  Hình ảnh minh họa
                </Text>
                <Pressable className="border border-dashed border-border rounded-xl py-3 items-center justify-center bg-surface-muted/10 active:bg-surface-muted/25">
                  <Text className="font-semibold text-xs text-muted">
                    Nhấn để chụp/tải ảnh đính kèm
                  </Text>
                </Pressable>
              </View>
            </View>

            <Button className="mt-2" onPress={handleCreateTicket}>
              Gửi yêu cầu bảo trì
            </Button>
          </View>

          {/* Tickets List */}
          <View className="gap-4">
            <Text className="font-display font-bold text-sm text-fg">
              Lịch sử sự cố đã báo
            </Text>

            <View className="gap-3">
              {tickets.map(t => (
                <View
                  key={t.id}
                  className="bg-white border border-border rounded-2xl p-4 gap-2"
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="font-semibold text-xs text-fg">
                      {t.title}
                    </Text>
                    <View className="flex-row items-center gap-1.5">
                      <Text className="font-body text-[9px] text-muted">
                        {t.createdAt}
                      </Text>
                      <View
                        className={`h-1.5 w-1.5 rounded-full ${
                          t.status === 'completed' ? 'bg-success' : 'bg-warning'
                        }`}
                      />
                    </View>
                  </View>

                  <Text className="font-body text-xs text-muted leading-4">
                    {t.description}
                  </Text>

                  {t.cost && (
                    <Text className="font-display font-bold text-[10px] text-primary mt-1">
                      Chi phí: {t.cost.toLocaleString('vi-VN')} VND
                    </Text>
                  )}

                  <View className="flex-row items-center justify-between border-t border-border/60 pt-2.5 mt-1">
                    <Text className="font-body text-[10px] text-muted">
                      Trạng thái xử lý:
                    </Text>
                    <Text
                      className={`font-semibold text-[10px] ${
                        t.status === 'completed'
                          ? 'text-success'
                          : 'text-warning'
                      } uppercase tracking-wider`}
                    >
                      {t.status === 'completed'
                        ? 'Đã hoàn thành'
                        : 'Đang xử lý'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </Screen>
  )
}
