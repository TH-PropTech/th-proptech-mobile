import { useEffect, useState, type ComponentProps } from 'react'
import {
  Image,
  ScrollView,
  Text,
  View,
  Pressable,
  FlatList,
  Modal,
  TextInput,
  Linking,
  Platform,
} from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { mobileRepository } from '@/data/repository'
import { formatMonthlyRent } from '@/shared/lib/format'
import type { PropertyDetail, AmenityKey } from '@/domain/types'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useApp } from '@/hooks/use-app'
import { PropertyAnalytics } from './property-analytics'

interface DetailScreenProps {
  id: string
}

const amenityLabels: Record<
  AmenityKey,
  { label: string; icon: ComponentProps<typeof Ionicons>['name'] }
> = {
  pool: { label: 'Hồ bơi', icon: 'water-outline' },
  gym: { label: 'Phòng gym', icon: 'fitness-outline' },
  parking: { label: 'Đỗ xe', icon: 'car-outline' },
  elevator: { label: 'Thang máy', icon: 'business-outline' },
  security: { label: 'Bảo vệ 24/7', icon: 'shield-checkmark-outline' },
  pets: { label: 'Thú cưng', icon: 'paw-outline' },
  park: { label: 'Công viên', icon: 'leaf-outline' },
}
const LABELS = [
  'Phòng khách',
  'Phòng ngủ',
  'Phòng vệ sinh',
  'Phòng bếp',
  'Ban công',
]

export function DetailScreen({ id }: DetailScreenProps): React.ReactElement {
  const insets = useSafeAreaInsets()
  const { favorites, toggleFavorite } = useApp()
  const [property, setProperty] = useState<PropertyDetail | undefined>(
    undefined
  )
  const [loading, setLoading] = useState(true)

  // Carousel & Lightbox states
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [isLightboxVisible, setIsLightboxVisible] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)

  // Direct landlord chat states
  const [showChat, setShowChat] = useState(false)
  const [chatMessages, setChatMessages] = useState<
    { sender: 'user' | 'landlord'; text: string }[]
  >([])
  const [inputText, setInputText] = useState('')

  const favorite = favorites.includes(property?.id || '')

  useEffect(() => {
    if (id) {
      void mobileRepository.getProperty(id).then(data => {
        setProperty(data)
        setLoading(false)
      })
    }
  }, [id])

  const handleOpenMap = (): void => {
    if (!property) return
    const query = encodeURIComponent(property.address)
    const url = Platform.select({
      ios: `maps:0,0?q=${query}`,
      android: `geo:0,0?q=${query}`,
      default: `https://www.google.com/maps/search/?api=1&query=${query}`,
    })
    void Linking.canOpenURL(url).then(
      supp =>
        void Linking.openURL(
          supp
            ? url
            : `https://www.google.com/maps/search/?api=1&query=${query}`
        )
    )
  }

  const handleSendMessage = (): void => {
    const trimmed = inputText.trim()
    if (!trimmed) return
    setChatMessages(prev => [...prev, { sender: 'user', text: trimmed }])
    setInputText('')
    setTimeout(() => {
      setChatMessages(prev => [
        ...prev,
        {
          sender: 'landlord',
          text: 'Chào bạn, cảm ơn bạn đã quan tâm đến căn hộ này. Mình sẵn sàng hỗ trợ bạn đi xem nhà trực tiếp nhé.',
        },
      ])
    }, 1000)
  }

  if (loading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center bg-bg">
          <Text className="font-body text-sm text-muted">
            Đang tải căn hộ...
          </Text>
        </View>
      </Screen>
    )
  }

  if (!property) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center bg-bg gap-3 px-6">
          <Text className="font-display font-bold text-lg text-fg">
            Không tìm thấy căn hộ
          </Text>
          <Button onPress={() => router.back()}>Quay lại</Button>
        </View>
      </Screen>
    )
  }

  return (
    <Screen scroll={false} padded={false}>
      {/* Absolute Back & Header Action overlay */}
      <View className="absolute left-0 right-0 top-14 px-5 z-20 flex-row justify-between items-center">
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full bg-black/45 active:bg-black/60 shadow-md"
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </Pressable>
        <Pressable
          onPress={() => toggleFavorite(property.id)}
          className="h-10 w-10 items-center justify-center rounded-full bg-black/45 active:bg-black/60 shadow-md"
        >
          <Ionicons
            name={favorite ? 'heart' : 'heart-outline'}
            size={20}
            color={favorite ? '#D64545' : '#FFFFFF'}
          />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 150 }}
        className="flex-1 bg-transparent"
      >
        {/* Gallery Carousel */}
        <View className="relative">
          <FlatList
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            data={property.gallery}
            keyExtractor={(url, index) => `${url}-${index}`}
            onMomentumScrollEnd={event => {
              const slideWidth = event.nativeEvent.layoutMeasurement.width
              if (slideWidth > 0)
                setActiveImageIndex(
                  Math.round(event.nativeEvent.contentOffset.x / slideWidth)
                )
            }}
            renderItem={({ item, index }) => (
              <Pressable
                onPress={() => {
                  setLightboxIndex(index)
                  setIsLightboxVisible(true)
                }}
              >
                <Image
                  source={{ uri: item }}
                  className="h-72 w-screen bg-surface-muted"
                  resizeMode="cover"
                />
              </Pressable>
            )}
          />
          {/* Room Label Overlay */}
          <View className="absolute bottom-4 left-5 bg-black/60 px-3 py-1.5 rounded-xl border border-white/10">
            <Text className="text-white text-[10px] font-bold uppercase tracking-wider">
              {LABELS[activeImageIndex] || 'Hình ảnh'}
            </Text>
          </View>
          {/* Index Page Indicator */}
          <View className="absolute bottom-4 right-5 bg-black/60 px-3 py-1.5 rounded-xl border border-white/10">
            <Text className="text-white font-mono text-[10px] font-bold">
              {activeImageIndex + 1} / {property.gallery.length}
            </Text>
          </View>
        </View>

        {/* Content Box */}
        <View className="px-5 py-6 gap-6">
          {/* Header section */}
          <View className="gap-2">
            <View className="flex-row items-center gap-2">
              <Badge variant="success">Còn trống</Badge>
              {property.verified && (
                <View className="flex-row items-center gap-1 bg-primary-soft rounded-full px-2.5 py-1">
                  <Ionicons name="checkmark-circle" size={14} color="#C65A3A" />
                  <Text className="font-semibold text-[10px] text-primary">
                    ĐÃ XÁC MINH
                  </Text>
                </View>
              )}
            </View>
            <Text className="font-display font-bold text-2xl text-fg leading-8">
              {property.title}
            </Text>
            <Pressable
              onPress={handleOpenMap}
              className="flex-row items-center gap-1.5 active:opacity-60 py-1"
            >
              <Ionicons name="location" size={16} color="#C65A3A" />
              <Text
                className="font-body text-sm text-primary underline flex-1"
                numberOfLines={2}
              >
                {property.address}
              </Text>
            </Pressable>
          </View>

          {/* Pricing & Area Banner */}
          <View className="flex-row border-y border-border py-4 justify-between bg-surface-muted/30 rounded-xl px-4">
            <View className="gap-1">
              <Text className="font-body text-[10px] text-muted uppercase tracking-wider">
                Giá thuê tháng
              </Text>
              <Text className="font-bold text-lg text-primary">
                {formatMonthlyRent(property.priceMonthly)}
              </Text>
            </View>
            <View className="w-px bg-border h-8 self-center" />
            <View className="gap-1">
              <Text className="font-body text-[10px] text-muted uppercase tracking-wider">
                Diện tích
              </Text>
              <Text className="font-bold text-lg text-fg">
                {property.area} m²
              </Text>
            </View>
            <View className="w-px bg-border h-8 self-center" />
            <View className="gap-1">
              <Text className="font-body text-[10px] text-muted uppercase tracking-wider">
                Phòng ngủ
              </Text>
              <Text className="font-bold text-lg text-fg">
                {property.bedrooms} PN
              </Text>
            </View>
          </View>

          {/* 360 Tour Banner */}
          {property.images360 && property.images360.length > 0 && (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/properties/vr-tour',
                  params: {
                    images360: JSON.stringify(property.images360 || []),
                    title: property.title,
                  },
                })
              }
              className="bg-primary/5 border border-primary/20 rounded-2xl p-4 flex-row items-center justify-between active:bg-primary/10 transition-all"
            >
              <View className="flex-1 gap-1">
                <View className="flex-row items-center gap-1.5">
                  <View className="bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">
                    <Text className="font-bold text-[9px] text-primary uppercase tracking-wider">
                      Mới
                    </Text>
                  </View>
                  <Text className="font-display font-bold text-sm text-fg">
                    Xem VR Tour 360°
                  </Text>
                </View>
                <Text className="font-body text-xs text-muted leading-4">
                  Tham quan thực tế ảo toàn cảnh các phòng của căn hộ
                </Text>
              </View>
              <View className="h-10 w-10 rounded-full bg-primary items-center justify-center shadow-lg shadow-primary/20">
                <Ionicons name="compass-outline" size={20} color="#FFFFFF" />
              </View>
            </Pressable>
          )}

          {/* Description */}
          <View className="gap-2.5">
            <Text className="font-display font-bold text-base text-fg">
              Thông tin chi tiết
            </Text>
            <Text className="font-body text-sm text-fg leading-6 text-muted">
              {property.description}
            </Text>
          </View>

          {/* Specifications */}
          <View className="gap-3">
            <Text className="font-display font-bold text-base text-fg">
              Thông số căn hộ
            </Text>
            <View className="bg-surface border border-border rounded-2xl p-4 gap-3">
              {[
                { label: 'Hướng nhà', value: property.direction },
                { label: 'Hướng ban công', value: property.balconyDirection },
                { label: 'Tình trạng bàn giao', value: property.furniture },
                { label: 'Thời gian dọn vào', value: property.moveInTime },
                { label: 'Điện', value: property.electricity },
                { label: 'Nước', value: property.water },
              ].map((spec, index) => (
                <View
                  key={index}
                  className={`flex-row justify-between py-1.5 ${index > 0 ? 'border-t border-border/40' : ''}`}
                >
                  <Text className="font-body text-sm text-muted">
                    {spec.label}
                  </Text>
                  <Text className="font-semibold text-sm text-fg">
                    {spec.value}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Amenities Grid */}
          <View className="gap-3">
            <Text className="font-display font-bold text-base text-fg">
              Tiện ích nội khu
            </Text>
            <View className="flex-row flex-wrap gap-2.5">
              {property.amenities.map(key => {
                const item = amenityLabels[key]
                if (!item) return null
                return (
                  <View
                    key={key}
                    className="flex-row items-center gap-1.5 bg-surface border border-border rounded-full px-3.5 py-2"
                  >
                    <Ionicons name={item.icon} size={15} color="#C65A3A" />
                    <Text className="font-semibold text-xs text-muted">
                      {item.label}
                    </Text>
                  </View>
                )
              })}
            </View>
          </View>

          {/* Property Analytics & Data Visualizations */}
          <PropertyAnalytics property={property} />

          {/* Reviews Section */}
          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <Text className="font-display font-bold text-base text-fg">
                Đánh giá khách thuê
              </Text>
              <Text className="font-bold text-[10px] text-success bg-success/10 px-2 py-0.5 rounded-full">
                98% Tín nhiệm
              </Text>
            </View>
            <View className="bg-surface border border-border rounded-2xl p-4 gap-4">
              {[
                {
                  name: 'Trần Minh H.',
                  date: '15/05/2026',
                  stars: '5.0 sao',
                  content:
                    'Căn hộ rất sạch sẽ, đúng như hình ảnh thực tế trên app. Chủ nhà nhiệt tình hỗ trợ và ký kết hợp đồng rất nhanh chóng.',
                },
                {
                  name: 'Nguyễn Quốc T.',
                  date: '28/04/2026',
                  stars: '4.5 sao',
                  content:
                    'Không gian yên tĩnh, dịch vụ quản lý tòa nhà tốt. Các hóa đơn thanh toán đều rõ ràng trên lịch sử blockchain.',
                },
              ].map((rev, idx) => (
                <View
                  key={idx}
                  className={`${idx > 0 ? 'border-t border-border/40 pt-3' : ''} gap-1`}
                >
                  <View className="flex-row justify-between items-center">
                    <Text className="font-bold text-xs text-fg">
                      {rev.name}
                    </Text>
                    <Text className="text-[10px] text-muted">{rev.date}</Text>
                  </View>
                  <Text className="text-xs text-amber-500 font-bold">
                    {rev.stars}
                  </Text>
                  <Text className="text-xs text-muted leading-5">
                    {rev.content}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Pinned Bottom CTAs Bar */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="absolute bottom-0 left-0 right-0 border-t border-border bg-surface px-5 pt-4 pb-4 flex-row gap-3 items-center"
      >
        <Pressable
          onPress={() => setShowChat(true)}
          className="h-[52px] w-[52px] items-center justify-center rounded-xl border border-border bg-surface-muted active:bg-border/60"
        >
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={22}
            color="#C65A3A"
          />
        </Pressable>

        <Button
          className="flex-1 bg-surface border border-primary text-primary"
          variant="secondary"
          onPress={() =>
            router.push({
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              pathname: '/properties/vr-tour' as any,
              params: { id: property.id },
            })
          }
        >
          <Ionicons name="videocam-outline" size={16} color="#C65A3A" />
          <Text className="text-primary font-semibold ml-2">Xem VR 360°</Text>
        </Button>
        <Button
          className="flex-1"
          onPress={() =>
            router.push({
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              pathname: '/properties/booking' as any,
              params: { id: property.id, title: property.title },
            })
          }
        >
          Đặt lịch xem nhà
        </Button>
      </View>

      {/* Landlord Chat Modal */}
      <Modal visible={showChat} animationType="slide" transparent={true}>
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-surface rounded-t-3xl h-[60%] flex-col">
            {/* Header */}
            <View className="bg-primary px-5 py-4 flex-row justify-between items-center rounded-t-3xl">
              <View>
                <Text className="font-display font-bold text-sm text-white">
                  Chủ nhà (Nguyễn Văn A)
                </Text>
                <Text className="font-body text-[10px] text-white/80">
                  Phản hồi trong vài phút
                </Text>
              </View>
              <Pressable
                onPress={() => setShowChat(false)}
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
                      className={`max-w-[80%] rounded-2xl p-3 ${msg.sender === 'user' ? 'bg-primary rounded-br-none' : 'bg-surface border border-border rounded-bl-none'}`}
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
                onPress={handleSendMessage}
                className="bg-primary rounded-xl px-4 py-2.5 active:scale-95"
              >
                <Text className="font-display font-bold text-xs text-white">
                  Gửi
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Lightbox Fullscreen Modal */}
      <Modal
        visible={isLightboxVisible}
        transparent={true}
        animationType="fade"
      >
        <View className="flex-1 bg-black justify-between py-12">
          <View className="px-5 flex-row justify-between items-center mt-4">
            <Text className="text-white font-semibold text-xs bg-white/10 px-3 py-1.5 rounded-full">
              {LABELS[lightboxIndex] || 'Hình ảnh'} ({lightboxIndex + 1} /{' '}
              {property.gallery.length})
            </Text>
            <Pressable
              onPress={() => setIsLightboxVisible(false)}
              className="h-9 w-9 items-center justify-center rounded-full bg-white/20 active:scale-95"
            >
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Main Image View */}
          <View className="flex-1 justify-center items-center relative">
            <Image
              source={{ uri: property.gallery[lightboxIndex] }}
              className="w-screen h-[450px]"
              resizeMode="contain"
            />
            {/* Prev/Next arrows overlay */}
            <View className="absolute left-4 right-4 flex-row justify-between w-[92%] z-30">
              <Pressable
                onPress={() =>
                  setLightboxIndex(
                    prev =>
                      (prev - 1 + property.gallery.length) %
                      property.gallery.length
                  )
                }
                className="h-12 w-12 items-center justify-center rounded-full bg-black/45 active:scale-90"
              >
                <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
              </Pressable>
              <Pressable
                onPress={() =>
                  setLightboxIndex(prev => (prev + 1) % property.gallery.length)
                }
                className="h-12 w-12 items-center justify-center rounded-full bg-black/45 active:scale-90"
              >
                <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>

          {/* Thumbnails */}
          <View className="h-16 justify-center items-center">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
            >
              {property.gallery.map((url, idx) => (
                <Pressable
                  key={idx}
                  onPress={() => setLightboxIndex(idx)}
                  className={`w-14 h-10 rounded-lg overflow-hidden border-2 ${
                    lightboxIndex === idx
                      ? 'border-primary'
                      : 'border-transparent opacity-60'
                  }`}
                >
                  <Image
                    source={{ uri: url }}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  )
}
