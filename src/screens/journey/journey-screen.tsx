import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { router, useFocusEffect, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { themeColors } from '@/shared/config/theme'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import { useJourneyState } from './use-journey-state'
import { useApp } from '@/hooks/use-app'
import { canSwitchRole } from '@/domain/role'
import {
  CONTRACT_STATUS_META,
  getContractActionLabel,
  type JourneyContractStatusTone,
} from '@/features/journey/contract-status-meta'
import { ASSISTANT_FAB_CLEARANCE } from '@/screens/assistant/assistant-fab'
import { formatApplicationRejectionReason } from './rejection-reason'

type ListFilter = 'all' | 'pending' | 'active' | 'closed'

function getToneClasses(tone?: JourneyContractStatusTone): {
  bg: string
  text: string
} {
  if (tone === 'success') {
    return { bg: 'bg-success-soft', text: 'text-success-strong' }
  }
  if (tone === 'warning') {
    return { bg: 'bg-warning-soft', text: 'text-warning-strong' }
  }
  if (tone === 'danger') {
    return { bg: 'bg-danger-soft', text: 'text-danger-strong' }
  }
  return { bg: 'bg-surface-muted', text: 'text-muted' }
}

export function JourneyScreen(): React.ReactElement {
  const state = useJourneyState()
  const [filter, setFilter] = useState<ListFilter>('all')

  // Lần focus đầu trùng lúc mount, hook đã tự tải; chỉ tải lại khi quay lại tab.
  // reload để trong ref để đổi vai không kích hoạt lại focus effect (hook đã tải theo vai mới).
  const reloadRef = useRef(state.reload)
  useEffect(() => {
    reloadRef.current = state.reload
  }, [state.reload])
  const isFirstFocus = useRef(true)
  useFocusEffect(
    useCallback(() => {
      if (isFirstFocus.current) {
        isFirstFocus.current = false
        return
      }
      void reloadRef.current()
    }, [])
  )

  const refreshControl = usePullRefresh(state.reload)
  const { user } = useApp()
  const canToggleRole = canSwitchRole(user)

  const filteredItems = useMemo(() => {
    const list = state.items ?? []
    if (filter === 'pending') return list.filter(i => i.isPending)
    if (filter === 'active')
      return list.filter(i => !i.isPending && !i.isClosed)
    if (filter === 'closed') return list.filter(i => i.isClosed)
    return list
  }, [state.items, filter])

  return (
    <Screen scroll={false} padded={false}>
      {/* Title & App Header */}
      <View className="px-5">
        <AppHeader
          title="Hồ sơ thuê"
          actions={
            <View className="flex-row items-center gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Lịch hẹn xem nhà"
                onPress={() => router.push('/profile/appointments' as Href)}
                className="min-h-[44px] flex-row items-center gap-1.5 rounded-full border border-border bg-surface px-3 active:bg-surface-muted"
              >
                <Ionicons
                  name="calendar-outline"
                  size={16}
                  color={themeColors.fg}
                />
                <Text
                  numberOfLines={1}
                  className="font-semibold text-xs text-fg"
                >
                  Lịch hẹn
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Hợp đồng của tôi"
                onPress={() => router.push('/contracts' as Href)}
                className="min-h-[44px] flex-row items-center gap-1.5 rounded-full border border-border bg-surface px-3 active:bg-surface-muted"
              >
                <Ionicons
                  name="document-text-outline"
                  size={16}
                  color={themeColors.fg}
                />
                <Text
                  numberOfLines={1}
                  className="font-semibold text-xs text-fg"
                >
                  Hợp đồng
                </Text>
              </Pressable>
            </View>
          }
        />
      </View>

      {/* Vai đang xem; đổi vai dùng chung với màn Hồ sơ */}
      {canToggleRole ? (
        <View className="px-5 pb-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đổi vai trò đang xem"
            onPress={() =>
              state.setRoleTab(
                state.roleTab === 'tenant' ? 'landlord' : 'tenant'
              )
            }
            className="min-h-[44px] flex-row items-center justify-between rounded-xl border border-border bg-surface px-4 active:bg-surface-muted"
          >
            <Text className="font-semibold text-xs text-fg">
              Đang xem:{' '}
              {state.roleTab === 'tenant' ? 'Tôi đi thuê' : 'Tôi cho thuê'}
            </Text>
            <View className="flex-row items-center gap-1.5">
              <Ionicons
                name="swap-horizontal"
                size={15}
                color={themeColors.primary}
              />
              <Text className="font-semibold text-xs text-primary">
                Đổi vai
              </Text>
            </View>
          </Pressable>
        </View>
      ) : null}

      {/* Filter Pills */}
      <View className="bg-surface border-b border-border">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingVertical: 10,
            gap: 8,
          }}
        >
          {(
            [
              { key: 'all', label: 'Tất cả' },
              { key: 'pending', label: 'Chờ duyệt' },
              { key: 'active', label: 'Đang xử lý' },
              { key: 'closed', label: 'Đã kết thúc' },
            ] as { key: ListFilter; label: string }[]
          ).map(tab => {
            const isActive = filter === tab.key
            return (
              <Pressable
                key={tab.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                onPress={() => setFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-full border min-h-[36px] items-center justify-center ${
                  isActive
                    ? 'bg-primary-soft border-primary/40'
                    : 'bg-surface border-border'
                }`}
              >
                <Text
                  numberOfLines={1}
                  className={`text-xs font-semibold ${
                    isActive ? 'text-primary' : 'text-muted'
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            )
          })}
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: 40 + ASSISTANT_FAB_CLEARANCE,
        }}
        className="flex-1 bg-transparent"
      >
        <View className="gap-4">
          {state.loadError ? (
            <View className="bg-surface border border-danger/30 rounded-2xl p-4 gap-2">
              <Text className="font-semibold text-xs text-danger">
                {state.loadError}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void state.reload()}
                className="self-start px-3 py-1.5 rounded-full bg-primary-soft"
              >
                <Text className="font-semibold text-xs text-primary">
                  Thử lại
                </Text>
              </Pressable>
            </View>
          ) : null}

          {state.isLoading && filteredItems.length === 0 ? (
            <View className="bg-surface border border-border rounded-2xl p-5">
              <Text className="font-body text-xs text-muted">
                Đang tải danh sách hồ sơ thuê...
              </Text>
            </View>
          ) : null}

          {!state.isLoading && filteredItems.length === 0 ? (
            <View className="bg-surface border border-border rounded-2xl p-5 gap-1.5">
              <Text className="font-display font-bold text-sm text-fg">
                {filter === 'pending'
                  ? 'Không có hồ sơ chờ duyệt'
                  : filter === 'active'
                    ? 'Không có hồ sơ đang xử lý'
                    : filter === 'closed'
                      ? 'Không có hồ sơ đã kết thúc'
                      : 'Chưa có hồ sơ nào'}
              </Text>
              <Text className="font-body text-xs text-muted leading-5">
                {state.roleTab === 'tenant'
                  ? 'Các yêu cầu thuê, lịch hẹn xem nhà và hợp đồng của bạn sẽ hiển thị tại đây.'
                  : 'Các yêu cầu thuê từ khách, lịch hẹn và hợp đồng cho thuê sẽ hiển thị tại đây.'}
              </Text>
            </View>
          ) : null}

          {filteredItems.map(item => {
            const isApplication = item.kind === 'application'
            const app = item.application
            const canNavToApplication = isApplication && Boolean(app?._id)
            const canNavToDetail = !isApplication
            const hasContractHandoff = isApplication && Boolean(item.contractId)
            const contractMeta = item.contractStatus
              ? CONTRACT_STATUS_META[item.contractStatus]
              : undefined
            const badgeLabel =
              hasContractHandoff && contractMeta
                ? contractMeta.label
                : item.statusLabel
            const badgeTone: JourneyContractStatusTone =
              hasContractHandoff && contractMeta
                ? contractMeta.tone
                : (item.statusTone ??
                  (item.isClosed
                    ? 'neutral-muted'
                    : item.isPending
                      ? 'warning'
                      : 'success'))
            const toneStyle = getToneClasses(badgeTone)
            const contractActionLabel = hasContractHandoff
              ? getContractActionLabel(
                  item.contractStatus,
                  state.roleTab,
                  item.signedByTenant
                )
              : null

            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`Mở chi tiết hồ sơ ${item.propertyTitle}`}
                disabled={!canNavToDetail && !canNavToApplication}
                onPress={() => {
                  if (canNavToApplication && app?._id) {
                    router.push(
                      `/journey/application/${encodeURIComponent(app._id)}?role=${state.roleTab}` as Href
                    )
                  } else if (canNavToDetail) {
                    router.push(
                      `/journey/${encodeURIComponent(item.id)}?role=${state.roleTab}` as Href
                    )
                  }
                }}
                className="bg-surface border border-border rounded-2xl p-4 gap-3 active:bg-surface-muted/40"
              >
                <View className="flex-row items-start justify-between gap-2">
                  <View className="flex-1 gap-1">
                    <Text
                      numberOfLines={2}
                      className="font-display font-bold text-sm text-fg"
                    >
                      {item.propertyTitle}
                    </Text>
                    {item.code ? (
                      <Text
                        numberOfLines={1}
                        className="font-body text-xs text-muted"
                      >
                        {`Mã hợp đồng: ${
                          item.code.length > 16
                            ? `${item.code.slice(0, 10)}...${item.code.slice(-4)}`
                            : item.code
                        }`}
                      </Text>
                    ) : null}
                  </View>
                  <View className="flex-row items-center gap-1.5 shrink-0">
                    <View
                      className={`px-2.5 py-1 rounded-full ${toneStyle.bg}`}
                    >
                      <Text
                        className={`font-semibold text-[11px] ${toneStyle.text}`}
                      >
                        {badgeLabel}
                      </Text>
                    </View>
                    {canNavToDetail || canNavToApplication ? (
                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color={themeColors.subtle}
                      />
                    ) : null}
                  </View>
                </View>

                {item.nextStep ? (
                  <Text className="font-body text-xs text-muted leading-5">
                    Hiện tại:{' '}
                    <Text
                      className={`font-semibold ${
                        state.roleTab === 'tenant'
                          ? 'text-primary'
                          : 'text-accent-DEFAULT'
                      }`}
                    >
                      {item.nextStep.label}
                    </Text>
                    {` - ${item.nextStep.description}`}
                  </Text>
                ) : item.applicationSummary ? (
                  <Text className="font-body text-xs text-muted leading-5">
                    {item.applicationSummary}
                  </Text>
                ) : null}

                {isApplication && app?.status === 'rejected' ? (
                  <Text className="font-body text-xs text-danger-strong leading-5">
                    {`Lý do: ${formatApplicationRejectionReason(app.reasonCode)}`}
                  </Text>
                ) : null}

                {hasContractHandoff &&
                item.contractId &&
                contractActionLabel ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={contractActionLabel}
                    onPress={event => {
                      event?.stopPropagation?.()
                      if (item.contractId) {
                        router.push(
                          `/contracts/${encodeURIComponent(item.contractId)}` as Href
                        )
                      }
                    }}
                    className={`min-h-[44px] items-center justify-center rounded-xl px-4 py-2.5 ${
                      contractActionLabel === 'Xem hợp đồng'
                        ? 'border border-border bg-surface active:bg-surface-muted'
                        : 'bg-primary active:opacity-85'
                    }`}
                  >
                    <Text
                      className={`font-semibold text-xs ${
                        contractActionLabel === 'Xem hợp đồng'
                          ? 'text-fg'
                          : 'text-on-primary'
                      }`}
                    >
                      {contractActionLabel}
                    </Text>
                  </Pressable>
                ) : null}

                {canNavToDetail || canNavToApplication ? (
                  <View className="flex-row items-center justify-end gap-1 pt-1">
                    <Text className="font-semibold text-[11px] text-primary">
                      Xem chi tiết
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={13}
                      color={themeColors.primary}
                    />
                  </View>
                ) : null}
              </Pressable>
            )
          })}
        </View>
      </ScrollView>
    </Screen>
  )
}
