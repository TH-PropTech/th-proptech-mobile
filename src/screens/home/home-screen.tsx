import {
  ScrollView,
  Text,
  View,
  Pressable,
  FlatList,
  Alert,
} from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useCallback, useEffect, useState } from 'react'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { ProjectCard } from '@/features/properties/project-card'
import { ListingCardSkeleton } from '@/features/properties/listing-card-skeleton'
import { StatsStrip } from '@/features/home/stats-strip'
import { PlatformFeatures } from '@/features/home/platform-features'
import { RentalSteps } from '@/features/home/rental-steps'
import { TrustReasons } from '@/features/home/trust-reasons'
import { TestimonialsSlider } from '@/features/home/testimonials-slider'
import { mobileRepository } from '@/data/repository'
import type { ProjectDetail } from '@/domain/types'
import { useApp } from '@/hooks/use-app'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import { useSyncKycStatus } from '@/hooks/use-sync-kyc-status'
import {
  RecommendationModal,
  useRecommendation,
  AIRecommendationSection,
} from '@/features/ai-recommendation'

export function HomeScreen(): React.ReactElement {
  const { user, authenticated, unreadCount, refreshUnreadCount } = useApp()
  const [featuredProjects, setFeaturedProjects] = useState<ProjectDetail[]>([])
  const [loadingProjects, setLoadingProjects] = useState(true)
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

  const loadProjects = useCallback(
    (): Promise<void> =>
      mobileRepository.listProjects().then(data => {
        setFeaturedProjects(data)
      }),
    []
  )

  useEffect(() => {
    void loadProjects()
      .catch(() => undefined)
      .finally(() => setLoadingProjects(false))
  }, [loadProjects])

  const syncKycStatus = useSyncKycStatus()
  useEffect(() => {
    if (authenticated) void syncKycStatus().catch(() => undefined)
    // Once per visit; a pull-to-refresh covers later changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated])

  const refreshControl = usePullRefresh(() =>
    Promise.allSettled([
      loadProjects(),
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
            `Chào mừng ${user?.fullName || 'bạn'} đến với TH PropTech.\n\nTài khoản của bạn đã được kích hoạt thành công. Hãy bắt đầu trải nghiệm bằng cách xác thực định danh (eKYC) và liên kết ví Blockchain bảo mật nhé!`,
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
        contentContainerStyle={{ paddingBottom: 40 }}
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
        <View className="mx-5 my-3 bg-surface rounded-3xl overflow-hidden shadow-sm border border-border">
          <View className="px-6 py-6 gap-4">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="font-body text-xs text-muted">
                  {authenticated ? 'Chào mừng trở lại,' : 'Chào mừng đến với'}
                </Text>
                <Text className="font-display text-xl font-bold text-fg mt-0.5">
                  {authenticated ? user.fullName : 'TH PropTech'}
                </Text>
              </View>
              {authenticated ? (
                user.kycStatus === 'verified' ? (
                  <Pressable
                    onPress={() => router.push('/(tabs)/profile')}
                    className="flex-row items-center gap-1 bg-success/10 border border-success/20 rounded-full px-2.5 py-1"
                  >
                    <Ionicons
                      name="shield-checkmark"
                      size={12}
                      color="#4CAF50"
                    />
                    <Text className="font-semibold text-[10px] uppercase text-success">
                      Đã định danh KYC
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => router.push('/(tabs)/profile')}
                    className="flex-row items-center gap-1 bg-red-100/80 border border-red-200 rounded-full px-2.5 py-1"
                  >
                    <Ionicons
                      name="warning-outline"
                      size={12}
                      color="#C65A3A"
                    />
                    <Text className="font-semibold text-[10px] uppercase text-[#C65A3A]">
                      Chưa KYC
                    </Text>
                  </Pressable>
                )
              ) : (
                <Pressable
                  onPress={() => router.push('/(auth)/login' as Href)}
                  className="flex-row items-center gap-1 bg-primary/10 border border-primary/20 rounded-full px-2.5 py-1"
                >
                  <Ionicons name="log-in-outline" size={12} color="#C65A3A" />
                  <Text className="font-semibold text-[10px] uppercase text-primary">
                    Đăng nhập
                  </Text>
                </Pressable>
              )}
            </View>

            <View className="gap-1 mt-2">
              <Text className="font-mono text-[10px] font-bold uppercase tracking-widest text-primary">
                Trustworthy PropTech SaaS
              </Text>
              <Text className="font-display text-2xl font-bold text-fg leading-8">
                Tìm căn hộ phù hợp,{'\n'}minh bạch từng bước.
              </Text>
            </View>

            {/* Search Trigger */}
            <Pressable
              onPress={() => router.push('/(tabs)/explore')}
              className="flex-row items-center gap-3 bg-surface-muted border border-border rounded-xl px-4 py-3 active:bg-surface-muted/80 mt-2"
            >
              <Ionicons name="search-outline" size={18} color="#A49389" />
              <Text className="font-body text-sm text-muted">
                Tìm kiếm căn hộ, dự án...
              </Text>
            </Pressable>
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
                  Tìm phòng ngay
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
                  Hành trình thuê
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
                  Blockchain Proofs
                </Text>
                <Text
                  numberOfLines={1}
                  className="font-body text-[11px] text-muted mt-0.5"
                >
                  Hợp đồng & hóa đơn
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
                AI-Powered Matching
              </Text>
            </View>
            <Text className="font-display text-base font-bold text-fg">
              Tìm căn hộ phù hợp bằng AI
            </Text>
            <Text className="font-body text-xs text-[#7A6A61] leading-relaxed">
              Khảo sát nhu cầu tài chính, khu vực và tiện ích của bạn để máy học
              Bayes tìm ra căn hộ hoàn hảo khớp 99%.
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

        {/* Featured Projects Slider */}
        <View className="py-4 gap-4">
          <View className="px-5 flex-row items-center justify-between">
            <Text className="font-display text-base font-bold text-fg">
              Dự án nổi bật
            </Text>
            <Pressable onPress={() => router.push('/(tabs)/explore')}>
              <Text className="font-semibold text-xs text-primary">
                Xem tất cả
              </Text>
            </Pressable>
          </View>

          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={featuredProjects}
            keyExtractor={item => item.id}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 16 }}
            renderItem={({ item }) => (
              <View className="w-72">
                <ProjectCard
                  project={item}
                  onPress={() => router.push('/(tabs)/explore')}
                />
              </View>
            )}
            ListEmptyComponent={
              loadingProjects ? (
                <View className="flex-row gap-4">
                  {[0, 1].map(index => (
                    <View key={index} className="w-72">
                      <ListingCardSkeleton variant="project" />
                    </View>
                  ))}
                </View>
              ) : null
            }
          />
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
      />
    </Screen>
  )
}
