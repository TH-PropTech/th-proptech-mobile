import { ScrollView, Text, View, Pressable, Alert } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { ChoiceChip } from '@/shared/ui/choice-chip'
import { themeColors } from '@/shared/config/theme'
import { StatsStrip } from '@/features/home/stats-strip'
import { PlatformFeatures } from '@/features/home/platform-features'
import { RentalSteps } from '@/features/home/rental-steps'
import { TrustReasons } from '@/features/home/trust-reasons'
import { TestimonialsSlider } from '@/features/home/testimonials-slider'
import { useApp } from '@/hooks/use-app'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import { useSyncKycStatus } from '@/hooks/use-sync-kyc-status'
import {
  RecommendationModal,
  useRecommendation,
  AIRecommendationSection,
} from '@/features/ai-recommendation'

const HERO_QUICK_FILTERS = [
  { label: 'TP.HCM', params: { city: 'TP.HCM' } },
  { label: 'Hà Nội', params: { city: 'Hà Nội' } },
  { label: 'Dưới 15tr', params: { maxPrice: '15' } },
  { label: '2 PN', params: { beds: '2' } },
] as const

export function HomeScreen(): React.ReactElement {
  const { user, authenticated, unreadCount, refreshUnreadCount } = useApp()
  const [isRecOpen, setIsRecOpen] = useState(false)

  const recommendation = useRecommendation()

  const handleOpenSurvey = (): void => {
    if (authenticated) {
      setIsRecOpen(true)
    } else {
      Alert.alert(
        'Yêu cầu đăng nhập',
        'Vui lòng đăng nhập để thực hiện khảo sát căn hộ.\n\nHệ thống AI cần liên kết thông tin khảo sát với tài khoản của bạn để đề xuất và lưu trữ danh sách phù hợp nhất.',
        [
          { text: 'Để sau', style: 'cancel' },
          {
            text: 'Đăng nhập',
            style: 'default',
            onPress: (): void => {
              router.push('/(auth)/login' as Href)
            },
          },
        ]
      )
    }
  }

  const syncKycStatus = useSyncKycStatus()
  useEffect(() => {
    if (authenticated) void syncKycStatus().catch(() => undefined)
    // Once per visit; a pull-to-refresh covers later changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated])

  const refreshControl = usePullRefresh(() =>
    Promise.allSettled([
      authenticated ? refreshUnreadCount() : undefined,
      authenticated ? syncKycStatus() : undefined,
    ])
  )

  useEffect(() => {
    SecureStore.getItemAsync('showWelcomeModal')
      .then(val => {
        if (val === 'true') {
          SecureStore.deleteItemAsync('showWelcomeModal').catch(() => {})
          Alert.alert(
            ' Chào mừng thành viên mới!',
            `Chào mừng ${user?.fullName || 'bạn'} đến với TH PropTech.\n\nTài khoản của bạn đã được kích hoạt thành công. Hãy bắt đầu trải nghiệm bằng cách xác minh danh tính và liên kết ví Blockchain bảo mật nhé!`,
            [{ text: 'Bắt đầu ngay', style: 'default' }]
          )
        }
      })
      .catch(() => {})
  }, [user])

  return (
    <Screen scroll={false} padded={false}>
      {/* Fixed App Header with margin padding */}
      <View className="px-5">
        <AppHeader
          title="TH PropTech"
          showLogo
          showNotifications
          notificationCount={unreadCount}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        contentContainerStyle={{ paddingBottom: 112 }}
        className="flex-1 bg-transparent"
      >
        {/* KYC Verification Alert Banner */}
        {authenticated && user && user.kycStatus !== 'verified' && (
          <View className="mx-5 mt-3 bg-red-50 border border-red-200/50 rounded-2xl p-4 flex-row items-center justify-between shadow-sm">
            <View className="flex-1 flex-row items-center gap-3">
              <View className="h-8 w-8 bg-red-100/50 rounded-full items-center justify-center">
                <Ionicons name="warning-outline" size={16} color="#C65A3A" />
              </View>
              <View className="flex-1">
                <Text className="font-bold text-xs text-fg">
                  Chưa xác thực danh tính CCCD
                </Text>
                <Text className="font-body text-[10px] text-muted mt-0.5">
                  Vui lòng hoàn tất xác thực danh tính để mở khóa đầy đủ quyền
                  lợi thuê nhà.
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/profile')}
              className="bg-[#C65A3A] px-3 py-1.5 rounded-full active:opacity-80 shrink-0"
            >
              <Text className="font-bold text-[10px] text-white">Xác thực</Text>
            </Pressable>
          </View>
        )}

        {/* Welcome Section - Premium Cream Banner */}
        <View className="mx-4 my-3 bg-surface rounded-2xl overflow-hidden shadow-sm border border-border">
          <View className="px-5 py-5 gap-3.5">
            <View className="flex-row items-center justify-between gap-2">
              <View className="flex-1 min-w-0 pr-1">
                <Text className="font-body text-xs text-muted">
                  {authenticated ? 'Chào mừng trở lại,' : 'Chào mừng đến với'}
                </Text>
                <Text
                  numberOfLines={1}
                  className="font-display text-xl font-bold text-fg mt-0.5"
                >
                  {authenticated ? user.fullName : 'TH PropTech'}
                </Text>
              </View>
              {authenticated ? (
                user.kycStatus === 'verified' ? (
                  <Pressable
                    onPress={() => router.push('/(tabs)/profile')}
                    hitSlop={8}
                    className="shrink-0 flex-row items-center gap-1 bg-success/10 border border-success/20 rounded-full px-2.5 py-1"
                  >
                    <Ionicons
                      name="shield-checkmark"
                      size={12}
                      color={themeColors.success}
                    />
                    <Text className="font-semibold text-[10px] uppercase text-success">
                      Đã xác minh
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => router.push('/(tabs)/profile')}
                    hitSlop={8}
                    className="shrink-0 flex-row items-center gap-1 bg-red-100/80 border border-red-200 rounded-full px-2.5 py-1"
                  >
                    <Ionicons
                      name="warning-outline"
                      size={12}
                      color={themeColors.primary}
                    />
                    <Text className="font-semibold text-[10px] uppercase text-[#C65A3A]">
                      Chưa xác minh
                    </Text>
                  </Pressable>
                )
              ) : (
                <Pressable
                  onPress={() => router.push('/(auth)/login' as Href)}
                  hitSlop={8}
                  className="shrink-0 flex-row items-center gap-1 bg-primary/10 border border-primary/20 rounded-full px-2.5 py-1"
                >
                  <Ionicons
                    name="log-in-outline"
                    size={12}
                    color={themeColors.primary}
                  />
                  <Text className="font-semibold text-[10px] uppercase text-primary">
                    Đăng nhập
                  </Text>
                </Pressable>
              )}
            </View>

            <View className="gap-1 mt-0.5">
              <Text className="font-mono text-[10px] font-bold uppercase tracking-widest text-primary">
                Thuê nhà minh bạch
              </Text>
              <Text className="font-display text-2xl font-bold text-fg leading-8">
                Tìm căn hộ phù hợp,{'\n'}minh bạch từng bước.
              </Text>
            </View>

            {/* Search Trigger + Quick Filter Entry */}
            <View className="flex-row items-center bg-bg border border-border rounded-xl pl-3.5 pr-1.5 min-h-[48px] mt-1 gap-2">
              <Pressable
                onPress={() => router.push('/(tabs)/explore')}
                className="flex-1 flex-row items-center gap-2.5 py-2.5 active:opacity-80"
              >
                <Ionicons
                  name="search-outline"
                  size={18}
                  color={themeColors.muted}
                />
                <Text
                  numberOfLines={1}
                  className="font-body text-sm text-muted flex-1"
                >
                  Tìm kiếm căn hộ, dự án...
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/(tabs)/explore',
                    params: { showFilters: '1' },
                  } as Href)
                }
                hitSlop={6}
                accessibilityLabel="Mở bộ lọc căn hộ"
                className="h-9 w-9 items-center justify-center rounded-lg bg-surface border border-border active:bg-surface-muted"
              >
                <Ionicons
                  name="options-outline"
                  size={17}
                  color={themeColors.primary}
                />
              </Pressable>
            </View>

            {/* Quick-Filter Chips */}
            <View className="flex-row flex-wrap gap-2">
              {HERO_QUICK_FILTERS.map(item => (
                <ChoiceChip
                  key={item.label}
                  size="sm"
                  label={item.label}
                  selected={false}
                  onPress={() =>
                    router.push({
                      pathname: '/(tabs)/explore',
                      params: item.params,
                    } as Href)
                  }
                />
              ))}
            </View>
          </View>
        </View>

        {/* Quick Actions Bento Grid */}
        <View className="px-5 py-4 gap-4">
          <Text className="font-display text-base font-bold text-fg">
            Thao tác nhanh
          </Text>
          <View className="flex-row flex-wrap justify-between gap-y-3">
            <Pressable
              onPress={() => router.push('/(tabs)/explore')}
              className="w-[48%] bg-[#C65A3A] rounded-3xl p-4 min-h-[110px] justify-between shadow-sm active:opacity-90"
            >
              <View className="h-9 w-9 bg-white/20 items-center justify-center rounded-xl self-start">
                <Ionicons name="search" size={18} color="#FFFDF9" />
              </View>
              <View>
                <Text
                  numberOfLines={1}
                  className="font-bold text-sm text-white"
                >
                  Tìm căn hộ ngay
                </Text>
                <Text
                  numberOfLines={1}
                  className="font-body text-[11px] text-white/80 mt-0.5"
                >
                  Lọc căn hộ theo nhu cầu
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/assistant')}
              className="w-[48%] bg-[#FFFDF9] border border-border rounded-3xl p-4 min-h-[110px] justify-between active:bg-surface-muted shadow-sm"
            >
              <View className="h-9 w-9 bg-[#FCEBD4] items-center justify-center rounded-xl self-start">
                <Ionicons name="sparkles" size={18} color="#C65A3A" />
              </View>
              <View>
                <Text numberOfLines={1} className="font-bold text-sm text-fg">
                  Trợ lý AI
                </Text>
                <Text
                  numberOfLines={1}
                  className="font-body text-[11px] text-muted mt-0.5"
                >
                  Tư vấn 24/7
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/journey')}
              className="w-[48%] bg-[#FFFDF9] border border-border rounded-3xl p-4 min-h-[110px] justify-between active:bg-surface-muted shadow-sm"
            >
              <View className="h-9 w-9 bg-primary-soft items-center justify-center rounded-xl self-start">
                <Ionicons name="time" size={18} color="#C65A3A" />
              </View>
              <View>
                <Text numberOfLines={1} className="font-bold text-sm text-fg">
                  Tiến trình thuê
                </Text>
                <Text
                  numberOfLines={1}
                  className="font-body text-[11px] text-muted mt-0.5"
                >
                  Theo dõi lịch hẹn & cọc
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/journey')}
              className="w-[48%] bg-[#FFFDF9] border border-border rounded-3xl p-4 min-h-[110px] justify-between active:bg-surface-muted shadow-sm"
            >
              <View className="h-9 w-9 bg-primary-soft items-center justify-center rounded-xl self-start">
                <Ionicons name="link" size={18} color="#C65A3A" />
              </View>
              <View>
                <Text numberOfLines={1} className="font-bold text-sm text-fg">
                  Hợp đồng & hóa đơn
                </Text>
                <Text
                  numberOfLines={1}
                  className="font-body text-[11px] text-muted mt-0.5"
                >
                  Đã lưu trữ an toàn
                </Text>
              </View>
            </Pressable>
          </View>
        </View>

        {/* AI Recommendation Banner */}
        <View className="mx-5 my-3 bg-[#FFFDF9] border border-[#E3D8D0] rounded-3xl p-5 shadow-sm overflow-hidden relative">
          <View className="absolute right-0 top-0 -mr-8 -mt-8 w-32 h-32 bg-[#C65A3A]/5 rounded-full blur-xl" />
          <View className="gap-3">
            <View className="flex-row items-center gap-1.5 bg-[#6B8E4E]/10 border border-[#6B8E4E]/20 rounded-full px-2.5 py-1 self-start">
              <Ionicons name="sparkles" size={10} color="#6B8E4E" />
              <Text className="font-mono text-[9px] font-bold uppercase text-[#6B8E4E]">
                Gợi ý bằng AI
              </Text>
            </View>
            <Text className="font-display text-base font-bold text-fg">
              Tìm căn hộ phù hợp bằng AI
            </Text>
            <Text className="font-body text-xs text-[#7A6A61] leading-relaxed">
              Khảo sát nhu cầu tài chính, khu vực và tiện ích của bạn để gợi ý
              những căn hộ phù hợp nhất.
            </Text>
            <Pressable
              onPress={handleOpenSurvey}
              className="bg-[#9F3F2A] py-2.5 rounded-full items-center justify-center mt-1 active:opacity-90 flex-row gap-1.5"
            >
              <Ionicons name="sparkles-outline" size={13} color="#FFF" />
              <Text className="font-bold text-xs text-white">
                Khảo sát ngay
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Stats Strip */}
        <View className="py-4">
          <StatsStrip />
        </View>

        {/* Recommended Slider / AI Recommendation */}
        <View className="py-4 gap-4">
          <AIRecommendationSection
            authenticated={authenticated}
            recommendation={recommendation}
            onOpenSurvey={() => setIsRecOpen(true)}
          />
        </View>

        {/* Platform Features */}
        <View className="py-4">
          <PlatformFeatures />
        </View>

        {/* Rental Process Steps */}
        <View className="py-4">
          <RentalSteps />
        </View>

        {/* Trust Reasons */}
        <View className="py-4">
          <TrustReasons />
        </View>

        {/* Testimonials */}
        <View className="py-4">
          <TestimonialsSlider />
        </View>
      </ScrollView>

      {/* AI Recommendation Modal */}
      <RecommendationModal
        visible={isRecOpen}
        onClose={() => setIsRecOpen(false)}
        recommendation={recommendation}
        isAuthenticated={authenticated}
      />
    </Screen>
  )
}
