import React, { useEffect } from 'react'
import {
  Pressable,
  ScrollView,
  Text,
  View,
  ActivityIndicator,
} from 'react-native'
import { Screen } from '@/shared/ui/screen'
import { Button } from '@/shared/ui/button'
import { router, type Href } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useApp } from '@/hooks/use-app'
import { canSwitchRole } from '@/domain/role'
import { LandlordWalletCard } from '@/features/wallet/components/LandlordWalletCard'
import { ProfileHeader } from './profile-header'
import { TabBills } from './tab-bills'
import { TabBlockchain } from './tab-blockchain'
import { TabSecurity } from './tab-security'
import { TabHandbook } from './tab-handbook'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import { useSyncKycStatus } from '@/hooks/use-sync-kyc-status'
import { useProfileState } from './use-profile-state'
import { PROFILE_FEATURE_LINKS } from './profile-feature-links'
import { themeColors } from '@/shared/config/theme'
import { Ionicons } from '@expo/vector-icons'
import type { ProfileTab } from './types'

const TABS: readonly { id: ProfileTab; label: string }[] = [
  { id: 'handbook', label: 'Cẩm nang' },
  { id: 'bills', label: 'Hóa đơn' },
  { id: 'blockchain', label: 'Nhật ký' },
  { id: 'security', label: 'Bảo mật' },
]

export function ProfileScreen(): React.ReactElement {
  const insets = useSafeAreaInsets()
  const { signOut, user } = useApp()
  const state = useProfileState()
  const showRoleToggle = canSwitchRole(user)

  const syncKycStatus = useSyncKycStatus()
  useEffect(() => {
    void syncKycStatus().catch(() => undefined)
    // Once per visit; a pull-to-refresh covers later changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const refreshControl = usePullRefresh(() =>
    Promise.allSettled([state.retry(), syncKycStatus()])
  )

  const handleSignOut = (): void => {
    state.handleSignOut(signOut)
  }

  // Đệm dưới đủ lớn để nút chat nổi (cao 52dp, cách đáy 75+insets.bottom) không che nội dung cuối
  const bottomPadding = Math.max(112, insets.bottom + 112)

  return (
    <Screen scroll={false} padded={false}>
      {/* App Header */}
      <View className="px-5 pt-3 pb-2 flex-row justify-between items-center bg-surface border-b border-border">
        <Text className="font-display text-lg font-bold text-fg">Cá nhân</Text>

        {showRoleToggle ? (
          <View className="bg-surface-muted border border-border p-0.5 rounded-full flex-row gap-0.5">
            <Pressable
              accessibilityRole="button"
              hitSlop={4}
              onPress={() => state.handleRoleChange('tenant')}
              className={`px-3.5 py-1.5 rounded-full ${state.role === 'tenant' ? 'bg-primary' : ''}`}
            >
              <Text
                className={`text-xs ${state.role === 'tenant' ? 'text-white font-bold' : 'text-muted font-semibold'}`}
              >
                Khách
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              hitSlop={4}
              onPress={() => state.handleRoleChange('landlord')}
              className={`px-3.5 py-1.5 rounded-full ${state.role === 'landlord' ? 'bg-primary' : ''}`}
            >
              <Text
                className={`text-xs ${state.role === 'landlord' ? 'text-white font-bold' : 'text-muted font-semibold'}`}
              >
                Chủ nhà
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomPadding }}
        className="flex-1 bg-transparent"
        refreshControl={refreshControl}
      >
        <ProfileHeader
          isKycVerified={state.isKycVerified}
          userName={user.fullName}
          userEmail={user.email}
          userPhone={user.phone}
        />

        {!state.isKycVerified && (
          <View className="mx-4 mt-4 bg-white border border-border rounded-2xl p-4 gap-3">
            <View className="flex-row items-center gap-2 border-b border-border/50 pb-2">
              <Ionicons name="shield-checkmark" size={16} color="#C65A3A" />
              <Text className="font-display text-xs font-bold text-fg">
                Yêu cầu xác minh danh tính
              </Text>
            </View>
            <Text className="text-[11px] text-muted leading-4">
              Bạn cần xác minh danh tính bằng ảnh hai mặt Căn cước công dân
              (CCCD) và ảnh khuôn mặt để kích hoạt chữ ký số và ký kết hợp đồng
              điện tử.
            </Text>
            <Pressable
              onPress={() => router.push('/profile/kyc' as Href)}
              accessibilityRole="button"
              className="rounded-xl py-2.5 items-center active:opacity-90 bg-primary"
            >
              <Text className="font-bold text-xs text-white">
                Xác minh danh tính
              </Text>
            </Pressable>
          </View>
        )}

        {state.role === 'landlord' ? (
          <View className="mb-4">
            <LandlordWalletCard />
          </View>
        ) : null}

        {state.role === 'tenant' && (
          <View className="border-b border-border bg-surface px-4 py-3.5">
            <Text className="mb-2.5 text-xs font-bold uppercase tracking-wide text-muted">
              Tiện ích thuê nhà
            </Text>
            <View className="flex-row gap-2">
              {PROFILE_FEATURE_LINKS.map(feature => (
                <Pressable
                  key={String(feature.href)}
                  accessibilityRole="button"
                  accessibilityHint={feature.description}
                  onPress={() => router.push(feature.href as Href)}
                  className="flex-1 min-h-[82px] items-center justify-start rounded-2xl border border-border bg-surface-muted px-2 pt-3.5 pb-2.5 active:opacity-80"
                >
                  <Ionicons
                    name={feature.icon}
                    size={20}
                    color={themeColors.primary}
                  />
                  <Text
                    numberOfLines={2}
                    className="mt-1.5 text-center text-xs font-bold text-fg leading-4"
                  >
                    {feature.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Landlord Listings Controls */}
        {state.role === 'landlord' && (
          <View className="bg-surface border-t border-b border-border px-4 pb-4 pt-3 flex-row gap-3">
            <Pressable
              onPress={() => router.push('/properties/new' as unknown as Href)}
              className="flex-1 bg-primary px-3 py-2.5 rounded-xl flex-row items-center justify-center gap-2 active:bg-primary-pressed"
            >
              <Ionicons name="add-circle-outline" size={16} color="white" />
              <Text className="font-semibold text-xs text-white">
                Đăng tin mới
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                router.push('/properties/my-listings' as unknown as Href)
              }
              className="flex-1 bg-surface border border-border px-3 py-2.5 rounded-xl flex-row items-center justify-center gap-2 active:bg-surface-muted"
            >
              <Ionicons name="list-outline" size={16} color={themeColors.fg} />
              <Text className="font-semibold text-xs text-fg">
                Quản lý tin đăng
              </Text>
            </Pressable>
          </View>
        )}

        {/* Appointments Quick Access (both Tenant & Landlord) */}
        <View className="border-b border-border bg-surface px-4 py-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lịch hẹn xem nhà"
            onPress={() => router.push('/profile/appointments' as Href)}
            className="flex-row items-center justify-between rounded-2xl border border-border bg-surface-muted px-4 py-3 active:opacity-85"
          >
            <View className="flex-row items-center gap-3">
              <View className="h-9 w-9 rounded-xl bg-primary-soft items-center justify-center">
                <Ionicons
                  name="calendar-outline"
                  size={18}
                  color={themeColors.primary}
                />
              </View>
              <View>
                <Text className="text-xs font-bold text-fg">
                  Lịch hẹn xem nhà
                </Text>
                <Text className="text-[11px] text-muted">
                  {state.role === 'landlord'
                    ? 'Duyệt, từ chối và theo dõi lịch hẹn từ khách'
                    : 'Theo dõi trạng thái và hủy lịch hẹn đã đặt'}
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={themeColors.muted}
            />
          </Pressable>
        </View>

        {/* Tab Navigation */}
        <View className="flex-row bg-surface border-b border-border px-2">
          {TABS.map(tab => {
            const isActive = state.activeTab === tab.id
            return (
              <Pressable
                key={tab.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                onPress={() => state.setActiveTab(tab.id)}
                className={`flex-1 items-center justify-center py-2 min-h-[44px] border-b-2 ${
                  isActive ? 'border-primary' : 'border-transparent'
                }`}
              >
                <Text
                  numberOfLines={1}
                  className={`text-xs ${
                    isActive
                      ? 'text-primary font-bold'
                      : 'text-muted font-semibold'
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            )
          })}
        </View>

        {/* Global Loading or Error for profile data */}
        {state.status === 'error' && state.activeTab === 'bills' ? (
          <View className="m-4 bg-white border border-danger/30 rounded-2xl p-5 items-center justify-center gap-3">
            <Ionicons name="alert-circle" size={32} color="#D9534F" />
            <Text className="text-xs text-center text-fg font-medium">
              {state.errorMessage ||
                'Không thể tải dữ liệu hóa đơn. Vui lòng thử lại.'}
            </Text>
            <Button
              variant="secondary"
              size="md"
              onPress={state.retry}
              className="border-primary"
            >
              Thử lại
            </Button>
          </View>
        ) : state.status === 'loading' && state.activeTab === 'bills' ? (
          <View className="m-4 bg-white border border-border rounded-2xl p-8 items-center justify-center gap-2">
            <ActivityIndicator size="small" color="#C65A3A" />
            <Text className="text-xs text-muted">
              Đang tải dữ liệu hóa đơn...
            </Text>
          </View>
        ) : (
          /* Tab Contents */
          <View className="p-4 gap-4">
            {state.activeTab === 'handbook' && <TabHandbook />}

            {state.activeTab === 'bills' && (
              <TabBills
                role={state.role}
                bills={state.bills}
                failedContracts={state.failedBillContracts}
                onRetryBills={state.retryBills}
                firstMonthPaid={state.firstMonthPaid}
                activeContract={state.activeContract}
              />
            )}

            {state.activeTab === 'blockchain' && (
              <TabBlockchain
                blockchainLogs={state.blockchainLogs}
                expandedLogId={state.expandedLogId}
                onToggleExpand={state.handleToggleLogExpand}
              />
            )}

            {state.activeTab === 'security' && (
              <TabSecurity
                activeSessions={state.activeSessions}
                setActiveSessions={state.setActiveSessions}
                notifChannels={state.notifChannels}
                setNotifChannels={state.setNotifChannels}
                onRevokeSession={state.handleRevokeSession}
                onToggleNotifChannel={state.handleToggleNotifChannel}
              />
            )}

            <Pressable
              accessibilityRole="button"
              onPress={handleSignOut}
              className="mt-2 min-h-11 rounded-xl border border-danger/30 bg-surface flex-row items-center justify-center gap-2 active:bg-danger-soft"
            >
              <Ionicons
                name="log-out-outline"
                size={16}
                color={themeColors.danger}
              />
              <Text className="text-xs font-bold text-danger">
                Đăng xuất tài khoản
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </Screen>
  )
}
