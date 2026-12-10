import { useEffect, useState, type ComponentProps } from 'react'
import {
  Image,
  ScrollView,
  Text,
  View,
  Pressable,
  FlatList,
  Linking,
  Platform,
  Alert,
  useWindowDimensions,
} from 'react-native'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { mobileRepository } from '@/data/repository'
import { formatMonthlyRent } from '@/shared/lib/format'
import type { PropertyDetail, AmenityKey } from '@/domain/types'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useApp } from '@/hooks/use-app'
import { PropertyAnalytics } from './property-analytics'
import { openConversation } from '@/features/direct-messaging/chat-api'
import { isListingOwner } from './components/is-listing-owner'
import { GalleryLightboxModal } from './components/gallery-lightbox-modal'
import { PropertySpecifications } from './components/property-specifications'
import { PropertyReviews } from './components/property-reviews'
import { ReportFormModal } from '@/features/safety-reports/components/ReportFormModal'
import { ViewingNoteSheet } from '@/features/viewing-notes/components/ViewingNoteSheet'
import { PropertyP1Features } from './components/property-p1-features'
import {
  RentalApplyCta,
  canApplyForRental,
} from './components/rental-apply-cta'
import { themeColors } from '@/shared/config/theme'
import { getAvailabilityBadge } from '@/features/properties/availability-badge'
import { isOwnListing } from '@/features/properties/own-listing'

interface DetailScreenProps {
  id: string
}

const DB_TO_AMENITY_KEY: Record<string, AmenityKey> = {
  'Bể bơi': 'pool',
  'Hồ bơi': 'pool',
  'Phòng gym': 'gym',
  'Bãi đỗ xe': 'parking',
  'Đỗ xe': 'parking',
  'Thang máy': 'elevator',
  'Bảo vệ 24/7': 'security',
  'Cho nuôi thú cưng': 'pets',
  'Thú cưng': 'pets',
  'Công viên': 'park',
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
  const { width: screenWidth } = useWindowDimensions()
  const { favorites, toggleFavorite, authenticated, user } = useApp()
  const [property, setProperty] = useState<PropertyDetail | undefined>(
    undefined
  )
  const [loading, setLoading] = useState(true)

  // Carousel & Lightbox states
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [isLightboxVisible, setIsLightboxVisible] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)

  const [showSafetyReport, setShowSafetyReport] = useState(false)
  const [showViewingNotes, setShowViewingNotes] = useState(false)
  const [openingChat, setOpeningChat] = useState(false)

  const favorite = favorites.includes(property?.id || '')

  useEffect(() => {
    if (id) {
      void mobileRepository
        .getProperty(id)
        .then(data => {
          setProperty(data)
        })
        .finally(() => setLoading(false))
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

  /** Mở hội thoại thật với chủ nhà rồi chuyển sang màn chat. */
  const handleOpenChat = async (): Promise<void> => {
    if (!property || openingChat) return
    if (!authenticated) {
      router.push('/(auth)/login' as Href)
      return
    }
    setOpeningChat(true)
    try {
      const conversation = await openConversation(property.id)
      router.push({
        pathname: '/messages/[id]',
        params: {
          id: conversation.id,
          title: property.landlord?.fullName ?? 'Chủ nhà',
        },
      } as unknown as Href)
    } catch {
      Alert.alert('Không mở được hội thoại', 'Vui lòng thử lại sau.')
    } finally {
      setOpeningChat(false)
    }
  }

  if (loading) {
    return (
      <Screen scroll={false} padded={false}>
        <View
          className="flex-1 bg-bg"
          accessible
          accessibilityLabel="Đang tải căn hộ"
          accessibilityState={{ busy: true }}
        >
          <Skeleton className="h-72 w-full rounded-none" />
          <View className="gap-3 px-5 pt-5">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-6 w-4/5" />
            <Skeleton className="h-5 w-2/5" />
            <View className="flex-row gap-3 pt-2">
              <Skeleton className="h-16 flex-1 rounded-xl" />
              <Skeleton className="h-16 flex-1 rounded-xl" />
              <Skeleton className="h-16 flex-1 rounded-xl" />
            </View>
            <Skeleton className="mt-2 h-3 w-full" />
            <Skeleton className="h-3 w-11/12" />
            <Skeleton className="h-3 w-3/4" />
          </View>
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

  const images360 = property.images360 ?? []
  const has360 = images360.length > 0
  const availability = getAvailabilityBadge(property)
  const canApply = canApplyForRental(property, authenticated, user)
  const openVrTour = (): void =>
    router.push({
      pathname: '/properties/vr-tour',
      params: { images360: JSON.stringify(images360), title: property.title },
    })

  return (
    <Screen scroll={false} padded={false}>
      {/* Absolute Back & Header Action overlay */}
      <View
        style={{ top: Math.max(insets.top + 8, 20) }}
        className="absolute left-0 right-0 px-5 z-20 flex-row justify-between items-center"
      >
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full bg-black/45 active:bg-black/60 shadow-md"
        >
          <Ionicons name="arrow-back" size={20} color={themeColors.onPrimary} />
        </Pressable>
        {!isOwnListing(property, user) && (
          <Pressable
            onPress={() => toggleFavorite(property.id, property.title)}
            className="h-10 w-10 items-center justify-center rounded-full bg-black/45 active:bg-black/60 shadow-md"
          >
            <Ionicons
              name={favorite ? 'heart' : 'heart-outline'}
              size={20}
              color={favorite ? themeColors.danger : themeColors.onPrimary}
            />
          </Pressable>
        )}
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
                  style={{ width: screenWidth, height: 288 }}
                  className="bg-surface-muted"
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
              <Badge variant={getAvailabilityBadge(property).variant}>
                {getAvailabilityBadge(property).label}
              </Badge>
              {property.verified && (
                <View className="flex-row items-center gap-1 bg-primary-soft rounded-full px-2.5 py-1">
                  <Ionicons
                    name="checkmark-circle"
                    size={14}
                    color={themeColors.primary}
                  />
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
              <Ionicons name="location" size={16} color={themeColors.primary} />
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

          {/* 360 Tour Banner: chỉ hiện khi căn hộ có ảnh 360 */}
          {has360 ? (
            <Pressable
              onPress={openVrTour}
              className="bg-primary/5 border border-primary/20 rounded-2xl p-4 flex-row items-center justify-between active:bg-primary/10"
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
                <Ionicons
                  name="compass-outline"
                  size={20}
                  color={themeColors.onPrimary}
                />
              </View>
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: '/properties/apartment-floorplan',
                params: { id: property.id },
              })
            }
            className="flex-row items-center gap-3 rounded-2xl border border-border bg-surface-muted p-4 active:bg-border/40"
          >
            <View className="h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Ionicons
                name="cube-outline"
                size={20}
                color={themeColors.primary}
              />
            </View>
            <View className="flex-1 gap-1">
              <Text className="font-display text-sm font-bold text-fg">
                Xem sơ đồ 3D minh hoạ
              </Text>
              <Text className="font-body text-xs leading-4 text-muted">
                Bố cục mô phỏng từ tin đăng, có thể khác hiện trạng thực tế.
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={themeColors.muted}
            />
          </Pressable>

          {/* Description */}
          {property.description?.trim() ? (
            <View className="gap-2.5">
              <Text className="font-display font-bold text-base text-fg">
                Thông tin chi tiết
              </Text>
              <Text className="font-body text-sm text-fg leading-6 text-muted">
                {property.description}
              </Text>
            </View>
          ) : null}

          {/* Specifications */}
          <PropertySpecifications property={property} />

          {/* Amenities Grid */}
          {property.amenities.length > 0 ? (
            <View className="gap-3">
              <Text className="font-display font-bold text-base text-fg">
                Tiện ích nội khu
              </Text>
              <View className="flex-row flex-wrap gap-2.5">
                {property.amenities.map(key => {
                  const normalizedKey =
                    DB_TO_AMENITY_KEY[key] || (key as AmenityKey)
                  const item = amenityLabels[normalizedKey]
                  const label = item?.label || key
                  const iconName = item?.icon || 'checkmark-circle-outline'
                  return (
                    <View
                      key={key}
                      className="flex-row items-center gap-1.5 bg-surface border border-border rounded-full px-3.5 py-2"
                    >
                      <Ionicons
                        name={iconName}
                        size={15}
                        color={themeColors.primary}
                      />
                      <Text className="font-semibold text-xs text-muted">
                        {label}
                      </Text>
                    </View>
                  )
                })}
              </View>
            </View>
          ) : null}

          <PropertyP1Features
            property={property}
            authenticated={authenticated}
            user={user}
          />

          {/* Property Analytics & Data Visualizations */}
          <PropertyAnalytics property={property} />

          {/* Landlord Info Section */}
          {property.landlord && (
            <View className="gap-3">
              <Text className="font-display font-bold text-base text-fg">
                Thông tin chủ nhà
              </Text>
              <View className="bg-surface border border-border rounded-2xl p-4 gap-4">
                <View className="flex-row items-center gap-4">
                  <Image
                    source={{
                      uri:
                        property.landlord.avatar ||
                        'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e',
                    }}
                    className="w-12 h-12 rounded-full border border-primary/20"
                  />
                  <View className="flex-1 justify-center">
                    <View className="flex-row items-center gap-1.5 flex-wrap">
                      <Text className="font-display font-bold text-sm text-fg">
                        {property.landlord.fullName}
                      </Text>
                      {property.landlord.kycStatus === 'verified' && (
                        <View className="flex-row items-center gap-1 bg-green-500/10 rounded-full px-2 py-0.5 border border-green-500/15">
                          <Text className="font-semibold text-[8px] text-green-600">
                            ĐÃ XÁC MINH
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text className="font-body text-xs text-muted">
                      Chủ sở hữu căn hộ
                    </Text>
                  </View>
                </View>

                <View className="border-t border-border/40 pt-3 gap-2">
                  <View className="flex-row items-center gap-2">
                    <Ionicons
                      name="call-outline"
                      size={14}
                      color={themeColors.primary}
                    />
                    <Text className="font-mono text-xs text-fg">
                      {property.landlord.phone}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-2">
                    <Ionicons
                      name="mail-outline"
                      size={14}
                      color={themeColors.primary}
                    />
                    <Text className="font-body text-xs text-fg">
                      {property.landlord.email}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          <View className="rounded-2xl border border-border bg-surface p-4">
            <Text className="text-sm font-bold text-fg">
              Đánh giá trước khi thuê
            </Text>
            <Text className="mb-3 mt-1 text-xs leading-5 text-muted">
              Báo cáo dấu hiệu bất thường của tin đăng.
            </Text>
            <View className="flex-row gap-3">
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowSafetyReport(true)}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-border bg-surface-muted px-3 py-3"
              >
                <Ionicons
                  name="shield-outline"
                  size={17}
                  color={themeColors.primary}
                />
                <Text className="text-xs font-bold text-fg">Báo cáo</Text>
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowViewingNotes(true)}
              className="mt-3 flex-row items-center justify-center gap-2 rounded-xl border border-border bg-surface-muted px-3 py-3"
            >
              <Ionicons
                name="document-text-outline"
                size={17}
                color={themeColors.primary}
              />
              <Text className="text-xs font-bold text-fg">
                Ghi chú xem nhà riêng tư
              </Text>
            </Pressable>
          </View>

          {/* Reviews Section */}
          <PropertyReviews apartmentId={property.id} />
        </View>
      </ScrollView>

      {/* Pinned Bottom CTAs Bar */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="absolute bottom-0 left-0 right-0 border-t border-border bg-surface px-5 pt-3"
      >
        {canApply &&
        !availability.isApplicationAllowed &&
        availability.label ? (
          <Text className="text-center text-xs text-muted mb-2 font-medium">
            {availability.label}
          </Text>
        ) : null}

        <View className="flex-row gap-2.5 items-center">
          {isListingOwner(property, user) ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Nhắn tin với chủ nhà"
              disabled={openingChat}
              onPress={() => void handleOpenChat()}
              className="h-[48px] w-[48px] items-center justify-center rounded-xl border border-border bg-surface-muted active:bg-border/60"
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={22}
                color={themeColors.primary}
              />
            </Pressable>
          )}

          {has360 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Xem VR"
              onPress={openVrTour}
              className="h-[48px] w-[48px] items-center justify-center rounded-xl border border-border bg-surface-muted active:bg-border/60"
            >
              <Ionicons
                name="videocam-outline"
                size={22}
                color={themeColors.primary}
              />
            </Pressable>
          ) : null}

          {isOwnListing(property, user) ? (
            <View className="min-h-11 flex-1 items-center justify-center rounded-xl border border-border bg-surface-muted">
              <Text className="text-muted font-semibold text-xs">
                Căn hộ của bạn
              </Text>
            </View>
          ) : !availability.isApplicationAllowed ? (
            // Căn đã giữ chỗ/cọc/thuê không nhận lịch xem (Backend cũng chặn).
            // Trạng thái đã hiện ngay phía trên nên nhãn chỉ nói ngắn, đọc đủ cho trình đọc màn hình.
            <View
              accessible
              accessibilityRole="text"
              accessibilityLabel={`${availability.label}, không nhận lịch xem`}
              className="min-h-11 flex-1 items-center justify-center rounded-xl border border-border bg-surface-muted px-2"
            >
              <Text
                numberOfLines={1}
                className="text-muted font-semibold text-xs"
              >
                Không nhận lịch xem
              </Text>
            </View>
          ) : (
            <Button
              className="flex-1"
              variant={canApply ? 'secondary' : 'primary'}
              onPress={() =>
                router.push({
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  pathname: '/properties/booking' as any,
                  params: { id: property.id, title: property.title },
                })
              }
            >
              <Text
                className={
                  canApply
                    ? 'text-primary font-semibold text-xs'
                    : 'text-white font-semibold text-xs'
                }
              >
                Đặt lịch xem
              </Text>
            </Button>
          )}

          {canApply ? (
            <RentalApplyCta
              property={property}
              authenticated={authenticated}
              user={user}
            />
          ) : null}
        </View>
      </View>
      {/* Lightbox Fullscreen Modal */}
      <GalleryLightboxModal
        visible={isLightboxVisible}
        onClose={() => setIsLightboxVisible(false)}
        gallery={property.gallery}
        lightboxIndex={lightboxIndex}
        setLightboxIndex={setLightboxIndex}
        labels={LABELS}
      />
      <ReportFormModal
        visible={showSafetyReport}
        targetType="listing"
        targetId={property.id}
        targetTitle={property.title}
        onClose={() => setShowSafetyReport(false)}
      />
      <ViewingNoteSheet
        visible={showViewingNotes}
        apartmentId={property.id}
        onClose={() => setShowViewingNotes(false)}
      />
    </Screen>
  )
}
