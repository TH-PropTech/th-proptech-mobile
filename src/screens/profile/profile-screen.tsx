import React, { useRef, useEffect } from 'react'
import {
  Pressable,
  ScrollView,
  Text,
  View,
  LayoutChangeEvent,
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
import { TabProgress } from './tab-progress'
import { TabBills } from './tab-bills'
import { TabMaintenance } from './tab-maintenance'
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
  { id: 'progress', label: 'Tiến trình' },
  { id: 'handbook', label: 'Cẩm nang' },
  { id: 'bills', label: 'Hóa đơn' },
  { id: 'maintenance', label: 'Bảo trì' },
  { id: 'blockchain', label: 'Nhật ký' },
  { id: 'security', label: 'Bảo mật' },
]

export function ProfileScreen(): React.ReactElement {
  const insets = useSafeAreaInsets()
  const { signOut, user } = useApp()
  const state = useProfileState()
  const showRoleToggle = canSwitchRole(user)

  const tabScrollRef = useRef<ScrollView>(null)
  const tabLayouts = useRef<Record<string, { x: number; width: number }>>({})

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

  const handleTabLayout = (tabId: string, event: LayoutChangeEvent): void => {
    const { x, width } = event.nativeEvent.layout
    tabLayouts.current[tabId] = { x, width }
  }

  // Tự động cuộn thanh tab khi tab đang chọn thay đổi
  useEffect(() => {
    const layout = tabLayouts.current[state.activeTab]
    if (layout && tabScrollRef.current) {
      tabScrollRef.current.scrollTo({
        x: Math.max(0, layout.x - 24),
        animated: true,
      })
    }
  }, [state.activeTab])

  // Đệm dưới đủ lớn để nút chat nổi (cao 52dp, cách đáy 75+insets.bottom) không che nội dung cuối
  const bottomPadding = Math.max(90, insets.bottom + 90)

  return (
    <Screen scroll={false} padded={false}>
      {/* App Header */}
      <View className="px-5 pt-3 pb-2 flex-row justify-between items-center bg-surface border-b border-border">
        <Text className="font-display text-lg font-bold text-fg">Cá nhân</Text>

        {showRoleToggle ? (
          <View className="bg-surface-muted border border-border p-0.5 rounded-full flex-row gap-0.5">
            <Pressable
              onPress={() => state.handleRoleChange('tenant')}
              className={`px-3 py-1.5 rounded-full ${state.role === 'tenant' ? 'bg-primary' : ''}`}
            >
              <Text
                className={`font-semibold text-[10px] ${state.role === 'tenant' ? 'text-white font-bold' : 'text-muted'}`}
              >
                Khách
              </Text>
            </Pressable>
            <Pressable
              onPress={() => state.handleRoleChange('landlord')}
              className={`px-3 py-1.5 rounded-full ${state.role === 'landlord' ? 'bg-primary' : ''}`}
            >
              <Text
                className={`font-semibold text-[10px] ${state.role === 'landlord' ? 'text-white font-bold' : 'text-muted'}`}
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

        {state.role === 'landlord' ? <LandlordWalletCard /> : null}

        <View className="border-b border-border bg-surface px-4 py-4">
          <Text className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">
            Tiện ích thuê nhà
          </Text>
          <View className="flex-row flex-wrap gap-3">
            {PROFILE_FEATURE_LINKS.map(feature => (
              <Pressable
                key={String(feature.href)}
                accessibilityRole="button"
                onPress={() => router.push(feature.href as Href)}
                className="w-[47%] rounded-2xl border border-border bg-surface-muted p-3 active:opacity-80"
              >
                <Ionicons
                  name={feature.icon}
                  size={20}
                  color={themeColors.primary}
                />
                <Text className="mt-2 text-xs font-bold text-fg">
                  {feature.label}
                </Text>
                <Text className="mt-1 text-[10px] leading-4 text-muted">
                  {feature.description}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Landlord Listings Controls */}
        {state.role === 'landlord' && (
          <View className="bg-white border-b border-border px-4 pb-4 pt-1 flex-row gap-3">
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

        {/* Tab Navigation with horizontal ScrollView + Layout tracking + Right edge indicator */}
        <View className="relative bg-surface border-b border-border">
          <ScrollView
            ref={tabScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingRight: 36, paddingLeft: 16 }}
            className="py-2 flex-row"
          >
            {TABS.map(tab => (
              <Pressable
                key={tab.id}
                onLayout={e => handleTabLayout(tab.id, e)}
                onPress={() => state.setActiveTab(tab.id)}
                className={`px-3.5 py-2 mr-3 border-b-2 ${
                  state.activeTab === tab.id
                    ? 'border-primary'
                    : 'border-transparent'
                }`}
              >
                <Text
                  className={`font-semibold text-xs ${
                    state.activeTab === tab.id
                      ? 'text-primary font-bold'
                      : 'text-muted'
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          {/* Subtle right edge indicator showing there are more scrollable tabs */}
          <View
            pointerEvents="none"
            className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-surface to-transparent justify-center items-end pr-1 opacity-70"
          >
            <Ionicons name="chevron-forward" size={14} color="#A49389" />
          </View>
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
            {state.activeTab === 'progress' && (
              <TabProgress
                role={state.role}
                isKycVerified={state.isKycVerified}
              />
            )}

            {state.activeTab === 'handbook' && <TabHandbook />}

            {state.activeTab === 'bills' && (
              <TabBills
                role={state.role}
                bills={state.bills}
                firstMonthPaid={state.firstMonthPaid}
                activeContract={state.activeContract}
              />
            )}

            {state.activeTab === 'maintenance' && (
              <TabMaintenance
                role={state.role}
                maintenanceTickets={state.maintenanceTickets}
                newTicketTitle={state.newTicketTitle}
                setNewTicketTitle={state.setNewTicketTitle}
                newTicketDesc={state.newTicketDesc}
                setNewTicketDesc={state.setNewTicketDesc}
                handleNewMaintenanceTicket={state.handleNewMaintenanceTicket}
                handleApproveTicket={state.handleApproveTicket}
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

            <Button variant="danger" className="mt-4" onPress={handleSignOut}>
              Đăng xuất tài khoản
            </Button>
          </View>
        )}
      </ScrollView>
    </Screen>
  )
}
