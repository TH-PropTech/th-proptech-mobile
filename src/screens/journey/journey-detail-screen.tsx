import React, { useCallback } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { router, useFocusEffect, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { ProgressBar } from '@/shared/ui/progress-bar'
import { JourneyRail } from '@/features/journey/journey-rail'
import { TransactionCard } from '@/features/journey/transaction-card'
import { shortenHash } from '@/shared/lib/format'
import {
  TransactionDetailsModal,
  ContractSignModal,
} from '@/features/journey/journey-modals'
import { describeDeadline } from './deadline-label'
import { getRecordEventLabel } from './record-event-label'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import { useJourneyState, type ActiveTab } from './use-journey-state'
import type { AppRole } from '@/domain/role'
import { TenantActionCards } from './components/tenant-action-cards'
import { LandlordActionCards } from './components/landlord-action-cards'
import { cancelBooking } from '@/features/journey/api/journey-api'
import { bookingStatusLabel } from '@/features/journey/booking-status'

export interface JourneyDetailScreenProps {
  itemId: string
  initialRole?: AppRole | undefined
}

export function JourneyDetailScreen({
  itemId,
  initialRole,
}: JourneyDetailScreenProps): React.ReactElement {
  const state = useJourneyState({ itemId, initialRole })
  useFocusEffect(
    useCallback(() => {
      void state.reload()
    }, [state.reload])
  )
  const refreshControl = usePullRefresh(state.reload)
  const deadline = describeDeadline(state.nextStep?.dueAt)
  const item = state.activeItem

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5">
        <AppHeader
          showBack
          title={item?.propertyTitle || 'Chi tiết hồ sơ'}
          {...(item?.code ? { subtitle: `Mã hợp đồng: ${item.code}` } : {})}
          actions={
            item?.contractId ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Mở hợp đồng chi tiết"
                onPress={() =>
                  router.push(`/contracts/${item.contractId}` as Href)
                }
                className="min-h-[44px] flex-row items-center gap-1.5 rounded-full border border-border bg-surface px-3 active:bg-surface-muted"
              >
                <Ionicons
                  name="document-text-outline"
                  size={16}
                  color="#C65A3A"
                />
                <Text
                  numberOfLines={1}
                  className="font-semibold text-xs text-primary"
                >
                  Hợp đồng
                </Text>
              </Pressable>
            ) : undefined
          }
        />
      </View>

      {/* Sub-tab Underline Header */}
      <View className="flex-row bg-surface border-b border-border px-5">
        {(['progress', 'transactions', 'blockchain'] as ActiveTab[]).map(
          tab => {
            const isActive = state.activeTab === tab
            return (
              <Pressable
                key={tab}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                onPress={() => state.setActiveTab(tab)}
                className={`flex-1 items-center justify-center min-h-[44px] py-2 border-b-2 ${
                  isActive ? 'border-primary' : 'border-transparent'
                }`}
              >
                <Text
                  numberOfLines={1}
                  className={`text-xs ${
                    isActive ? 'font-bold text-fg' : 'font-semibold text-muted'
                  }`}
                >
                  {tab === 'progress'
                    ? 'Tiến trình'
                    : tab === 'transactions'
                      ? 'Giao dịch'
                      : 'Đối soát'}
                </Text>
              </Pressable>
            )
          }
        )}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: 96,
        }}
        className="flex-1 bg-transparent"
      >
        {state.isLoading && !item ? (
          <View className="bg-surface border border-border rounded-2xl p-5">
            <Text className="font-body text-xs text-muted">
              Đang tải chi tiết hồ sơ...
            </Text>
          </View>
        ) : null}

        {!state.isLoading && !item ? (
          <View className="bg-surface border border-border rounded-2xl p-5 gap-2">
            <Text className="font-display font-bold text-sm text-fg">
              Không tìm thấy hồ sơ
            </Text>
            <Text className="font-body text-xs text-muted">
              Hồ sơ này có thể đã được cập nhật hoặc không còn tồn tại.
            </Text>
          </View>
        ) : null}

        {item && state.activeTab === 'progress' ? (
          <View className="gap-6">
            <View className="bg-surface border border-border rounded-2xl p-5 gap-4">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="font-display font-bold text-fg text-base">
                  {state.roleTab === 'tenant'
                    ? 'Tiến trình thuê nhà'
                    : 'Tiến trình cho thuê'}
                </Text>
                <View className="px-2.5 py-0.5 rounded-full bg-primary-soft">
                  <Text className="font-semibold text-[11px] text-primary">
                    {item.statusLabel}
                  </Text>
                </View>
              </View>
              <ProgressBar value={state.progress} label="Tiến độ hoàn thành" />
              {state.nextStep ? (
                <Text className="font-body text-xs text-muted leading-5">
                  Bước tiếp theo:{' '}
                  <Text
                    className={`font-semibold ${
                      state.roleTab === 'tenant'
                        ? 'text-primary'
                        : 'text-accent-DEFAULT'
                    }`}
                  >
                    {state.nextStep.label}
                  </Text>
                  {` - ${state.nextStep.description}`}
                  {deadline ? ` ${deadline.label}.` : ''}
                </Text>
              ) : null}
            </View>

            {state.roleTab === 'tenant' ? (
              <TenantActionCards
                steps={state.steps}
                handoverChecklist={state.handoverChecklist}
                signature={state.signature}
                setSignature={state.setSignature}
                handlePayDeposit={state.handlePayDeposit}
                setShowSignModal={state.setShowSignModal}
                handlePayFirstRent={state.handlePayFirstRent}
                toggleHandoverItem={state.toggleHandoverItem}
                handleConfirmHandover={state.handleConfirmHandover}
                moveOut={state.moveOut}
                moveOutContractId={state.moveOutContractId}
              />
            ) : (
              <LandlordActionCards
                steps={state.steps}
                handoverChecklist={state.handoverChecklist}
                signature={state.signature}
                setSignature={state.setSignature}
                handleApproveBooking={state.handleApproveBooking}
                handleConfirmLandlordDeposit={
                  state.handleConfirmLandlordDeposit
                }
                setShowSignModal={state.setShowSignModal}
                handleConfirmLandlordHandover={
                  state.handleConfirmLandlordHandover
                }
                toggleHandoverItem={state.toggleHandoverItem}
                onPayFirstRentConfirmed={state.setStepsAndTrigger}
              />
            )}

            <View className="bg-surface border border-border rounded-2xl p-6">
              <JourneyRail steps={state.steps} />
            </View>
          </View>
        ) : null}

        {item && state.activeTab === 'transactions' ? (
          <View className="gap-4">
            <Text className="font-display font-bold text-base text-fg">
              {state.roleTab === 'tenant'
                ? 'Lịch hẹn xem phòng'
                : 'Lịch hẹn từ khách thuê'}
            </Text>
            {state.bookings.length === 0 ? (
              <Text className="font-body text-xs text-muted">
                Chưa có lịch hẹn nào cho hồ sơ này.
              </Text>
            ) : null}
            {state.bookings.map(bk => (
              <TransactionCard
                key={bk.id}
                icon="calendar"
                title={bk.propertyTitle}
                subtitle={`Lịch hẹn: ${bk.visitAt}`}
                status={bookingStatusLabel(bk.status)}
                onPress={() =>
                  state.setSelectedTx({ type: 'booking', data: bk })
                }
              />
            ))}

            <Text className="font-display font-bold text-base text-fg mt-4">
              {state.roleTab === 'tenant'
                ? 'Hợp đồng thuê'
                : 'Hợp đồng cho thuê'}
            </Text>
            {state.contracts.length === 0 ? (
              <Text className="font-body text-xs text-muted">
                Chưa có hợp đồng cho hồ sơ này.
              </Text>
            ) : null}
            {state.contracts.map(ct => (
              <TransactionCard
                key={ct.id}
                icon="document-text"
                title={`Hợp đồng: ${ct.code ?? ct.id}`}
                subtitle={ct.propertyTitle}
                status={ct.status === 'active' ? 'Đang hiệu lực' : 'Chờ ký'}
                onPress={() =>
                  state.setSelectedTx({ type: 'contract', data: ct })
                }
              />
            ))}

            <Text className="font-display font-bold text-base text-fg mt-4">
              {state.roleTab === 'tenant'
                ? 'Hóa đơn thanh toán'
                : 'Hóa đơn cần thu'}
            </Text>
            {state.payments.length === 0 ? (
              <Text className="font-body text-xs text-muted">
                Chưa có hóa đơn nào cho hồ sơ này.
              </Text>
            ) : null}
            {state.payments.map(pm => (
              <TransactionCard
                key={pm.id}
                icon="wallet"
                title={pm.title}
                subtitle={`Hạn thanh toán: ${pm.dueDate}`}
                status={
                  pm.status === 'paid'
                    ? 'Đã thanh toán'
                    : pm.status === 'due'
                      ? 'Chưa thanh toán'
                      : 'Đang xử lý'
                }
                onPress={() =>
                  state.setSelectedTx({ type: 'payment', data: pm })
                }
              />
            ))}
          </View>
        ) : null}

        {item && state.activeTab === 'blockchain' ? (
          <View className="gap-4">
            <View className="bg-surface border border-border rounded-2xl p-5 gap-3">
              <View className="flex-row items-center gap-2">
                <Ionicons
                  name="link"
                  size={18}
                  color={state.roleTab === 'tenant' ? '#C65A3A' : '#D4964B'}
                />
                <Text className="font-display font-bold text-fg text-sm">
                  Mã xác thực giao dịch
                </Text>
              </View>
              <Text className="font-body text-xs text-muted leading-5">
                Các mốc quan trọng được lưu vết chống sửa đổi, giúp dễ dàng đối
                chứng và ngăn ngừa gian lận.
              </Text>
            </View>

            {state.records.length === 0 ? (
              <Text className="font-body text-xs text-muted">
                Chưa có mã xác thực giao dịch nào cho hồ sơ này.
              </Text>
            ) : null}

            {state.records.map(log => (
              <View
                key={log.id}
                className="bg-surface border border-border rounded-xl p-4 gap-2"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <View className="h-2 w-2 rounded-full bg-success" />
                    <Text className="font-bold text-xs text-fg uppercase">
                      {getRecordEventLabel(log.event)}
                    </Text>
                  </View>
                  <Text className="font-body text-[10px] text-muted">
                    {log.timestamp}
                  </Text>
                </View>
                <View className="flex-row justify-between items-center border-t border-border/60 pt-2.5 mt-1">
                  <Text className="font-body text-xs text-muted">
                    Mã xác thực:
                  </Text>
                  <Text className="font-mono text-xs text-primary">
                    {shortenHash(log.hash)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <TransactionDetailsModal
        visible={state.selectedTx !== null}
        tx={state.selectedTx}
        onClose={() => state.setSelectedTx(null)}
        onCancelBooking={
          state.roleTab === 'tenant'
            ? async (bookingId: string): Promise<void> => {
                await cancelBooking(bookingId)
                state.setSelectedTx(null)
                await state.reload()
              }
            : undefined
        }
      />

      <ContractSignModal
        visible={state.showSignModal}
        onClose={() => state.setShowSignModal(false)}
        onSign={
          state.roleTab === 'tenant'
            ? state.handleSignContract
            : state.handleSignLandlordContract
        }
      />
    </Screen>
  )
}
