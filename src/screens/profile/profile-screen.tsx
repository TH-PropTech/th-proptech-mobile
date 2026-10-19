import React from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { Screen } from '@/shared/ui/screen'
import { Button } from '@/shared/ui/button'
import { router, type Href } from 'expo-router'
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
import { ModalPropertySelector } from './modal-property-selector'
import { ModalContract } from './modal-contract'
import { ModalHandover } from './modal-handover'
import { ModalHandoverArchive } from './modal-handover-archive'
import { useProfileState } from './use-profile-state'
import { PROFILE_FEATURE_LINKS } from './profile-feature-links'
import { themeColors } from '@/shared/config/theme'

// Inline fallback for Ionicons if not imported or used directly
import { Ionicons as _Ionicons } from '@expo/vector-icons'

export function ProfileScreen(): React.ReactElement {
  const { signOut, user } = useApp()
  const state = useProfileState()
  const showRoleToggle = canSwitchRole(user)

  const handleSignOut = (): void => {
    state.handleSignOut(signOut)
  }

  return (
    <Screen scroll={false} padded={false}>
      {/* App Header */}
      <View className="px-5 pt-14 pb-2 flex-row justify-between items-center bg-surface border-b border-border">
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
        contentContainerStyle={{ paddingBottom: 60 }}
        className="flex-1 bg-transparent"
      >
        <ProfileHeader
          role={state.role}
          isKycVerified={state.isKycVerified}
          walletConnected={state.walletConnected}
          walletAddress={state.walletAddress}
          usdtBalance={state.usdtBalance}
          handleConnectWallet={state.handleConnectWallet}
          userName={user.fullName}
          userEmail={user.email}
        />

        {state.role === 'landlord' ? <LandlordWalletCard /> : null}

        {/* Property Selector for Landlord */}
        {state.role === 'landlord' && (
          <View className="bg-white border-b border-border p-4 flex-row justify-between items-center gap-3">
            <View className="flex-1">
              <Text className="font-bold text-[10px] text-muted uppercase">
                Căn hộ đang quản lý
              </Text>
              <Text
                className="font-display font-bold text-xs text-fg mt-0.5"
                numberOfLines={1}
              >
                {state.activeProperty.name}
              </Text>
            </View>
            <Pressable
              onPress={() => state.setShowPropertyModal(true)}
              className="bg-surface border border-border px-3 py-1.5 rounded-xl flex-row items-center gap-1.5 active:bg-surface-muted"
            >
              <Text className="font-semibold text-xs text-fg">Chọn căn hộ</Text>
              <Ionicons name="chevron-down" size={14} color={themeColors.fg} />
            </Pressable>
          </View>
        )}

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

        {/* Tab Navigation */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="border-b border-border bg-surface px-4 py-2 flex-row"
        >
          {(
            [
              { id: 'progress', label: 'Tiến trình' },
              { id: 'handbook', label: 'Cẩm nang' },
              { id: 'bills', label: 'Hóa đơn' },
              { id: 'maintenance', label: 'Bảo trì' },
              { id: 'blockchain', label: 'Nhật ký giao dịch' },
              { id: 'security', label: 'Bảo mật' },
            ] as const
          ).map(tab => (
            <Pressable
              key={tab.id}
              onPress={() => state.setActiveTab(tab.id)}
              className={`px-3.5 py-2 mr-3 border-b-2 ${
                state.activeTab === tab.id
                  ? 'border-primary'
                  : 'border-transparent'
              }`}
            >
              <Text
                className={`font-semibold text-xs ${state.activeTab === tab.id ? 'text-primary font-bold' : 'text-muted'}`}
              >
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Tab Contents */}
        <View className="p-4 gap-4">
          {state.activeTab === 'progress' && (
            <TabProgress
              role={state.role}
              isKycVerified={state.isKycVerified}
              cccdUploaded={state.cccdUploaded}
              depositPaid={state.depositPaid}
              contractSigned={state.contractSigned}
              firstMonthPaid={state.firstMonthPaid}
              handoverSigned={state.handoverSigned}
              leaseTerminated={state.leaseTerminated}
              activeProperty={state.activeProperty}
              activePropertyId={state.activePropertyId}
              progressPercent={state.progressPercent}
              handleKycUpload={state.handleKycUpload}
              handleVerifyKyc={state.handleVerifyKyc}
              handlePayDeposit={state.handlePayDeposit}
              handleOpenContractModal={state.handleOpenContractModal}
              handlePayRent={state.handlePayRent}
              handleViewSignedContract={state.handleViewSignedContract}
              handleTerminateLease={state.handleTerminateLease}
              setShowHandoverModal={state.setShowHandoverModal}
              setShowHandoverArchiveModal={state.setShowHandoverArchiveModal}
            />
          )}

          {state.activeTab === 'handbook' && <TabHandbook />}

          {state.activeTab === 'bills' && (
            <TabBills
              role={state.role}
              bills={state.bills}
              firstMonthPaid={state.firstMonthPaid}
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
              hasPasskey={state.hasPasskey}
              setHasPasskey={state.setHasPasskey}
              activeSessions={state.activeSessions}
              setActiveSessions={state.setActiveSessions}
              notifChannels={state.notifChannels}
              setNotifChannels={state.setNotifChannels}
            />
          )}

          <Button variant="danger" className="mt-4" onPress={handleSignOut}>
            Đăng xuất tài khoản
          </Button>
        </View>
      </ScrollView>

      {/* Modals */}
      <ModalPropertySelector
        visible={state.showPropertyModal}
        onClose={() => state.setShowPropertyModal(false)}
        properties={state.properties}
        activePropertyId={state.activePropertyId}
        onSelectProperty={state.handlePropertyChange}
      />

      <ModalContract
        visible={state.showContractModal}
        onClose={() => state.setShowContractModal(false)}
        role={state.role}
        contractViewOnly={state.contractViewOnly}
        activeProperty={state.activeProperty}
        handleSignContract={state.handleSignContract}
      />

      <ModalHandover
        visible={state.showHandoverModal}
        onClose={() => state.setShowHandoverModal(false)}
        handoverChecks={state.handoverChecks}
        setHandoverChecks={state.setHandoverChecks}
        handleConfirmHandover={state.handleConfirmHandover}
      />

      <ModalHandoverArchive
        visible={state.showHandoverArchiveModal}
        onClose={() => state.setShowHandoverArchiveModal(false)}
        role={state.role}
        activeProperty={state.activeProperty}
      />
    </Screen>
  )
}
const Ionicons = _Ionicons
