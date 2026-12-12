import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router, useFocusEffect, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import { useJourneyState } from './use-journey-state'
import { useApp } from '@/hooks/use-app'
import { canSwitchRole } from '@/domain/role'
import { respondRentalApplicationMobile } from '@/features/rental-application/api/rental-application-api'

type ListFilter = 'all' | 'pending' | 'active' | 'closed'

export function JourneyScreen(): React.ReactElement {
  const state = useJourneyState()
  const [filter, setFilter] = useState<ListFilter>('all')
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [savingAppId, setSavingAppId] = useState<string | null>(null)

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

  const handleRespondApplication = async (
    applicationId: string,
    status: 'accepted' | 'rejected'
  ): Promise<void> => {
    const reason = reasons[applicationId]?.trim()
    if (!reason) {
      Alert.alert('Lưu ý', 'Vui lòng nhập lý do trước khi xác nhận.')
      return
    }
    setSavingAppId(applicationId)
    try {
      await respondRentalApplicationMobile(applicationId, status, reason)
      await state.reload()
    } catch (err) {
      Alert.alert(
        'Không thể cập nhật',
        err instanceof Error ? err.message : 'Vui lòng thử lại sau.'
      )
    } finally {
      setSavingAppId(null)
    }
  }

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
                <Ionicons name="calendar-outline" size={16} color="#2B211E" />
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
                  color="#2B211E"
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
              <Ionicons name="swap-horizontal" size={15} color="#C65A3A" />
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
          paddingBottom: 112,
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
            const canNavToDetail = !isApplication
            const canNavToContract = isApplication && Boolean(item.contractId)

            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`Mở chi tiết hồ sơ ${item.propertyTitle}`}
                disabled={!canNavToDetail && !canNavToContract}
                onPress={() => {
                  if (canNavToDetail) {
                    router.push(
                      `/journey/${encodeURIComponent(item.id)}?role=${state.roleTab}` as Href
                    )
                  } else if (canNavToContract && item.contractId) {
                    router.push(
                      `/contracts/${encodeURIComponent(item.contractId)}` as Href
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
                      className={`px-2.5 py-1 rounded-full ${
                        item.isClosed
                          ? 'bg-surface-muted'
                          : item.isPending
                            ? 'bg-warning-soft'
                            : 'bg-primary-soft'
                      }`}
                    >
                      <Text
                        className={`font-semibold text-[11px] ${
                          item.isClosed
                            ? 'text-muted'
                            : item.isPending
                              ? 'text-warning'
                              : 'text-primary'
                        }`}
                      >
                        {item.statusLabel}
                      </Text>
                    </View>
                    {canNavToDetail || canNavToContract ? (
                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color="#A49389"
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

                {isApplication &&
                state.roleTab === 'landlord' &&
                app?.status === 'pending' ? (
                  <View className="gap-2 pt-1 border-t border-border/60">
                    <TextInput
                      value={reasons[app._id] ?? ''}
                      onChangeText={val =>
                        setReasons(prev => ({ ...prev, [app._id]: val }))
                      }
                      placeholder="Nhập lý do duyệt / từ chối..."
                      placeholderTextColor="#A49389"
                      className="rounded-xl border border-border bg-surface-muted/30 px-3 py-2 text-xs text-fg"
                    />
                    <View className="flex-row gap-2">
                      <Pressable
                        disabled={savingAppId === app._id}
                        onPress={() =>
                          void handleRespondApplication(app._id, 'rejected')
                        }
                        className="flex-1 rounded-xl border border-border bg-surface py-2 items-center"
                      >
                        <Text className="text-xs font-semibold text-fg">
                          Từ chối
                        </Text>
                      </Pressable>
                      <Pressable
                        disabled={savingAppId === app._id}
                        onPress={() =>
                          void handleRespondApplication(app._id, 'accepted')
                        }
                        className="flex-1 rounded-xl bg-primary py-2 items-center"
                      >
                        <Text className="text-xs font-semibold text-white">
                          Chấp nhận
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}
                {canNavToDetail || canNavToContract ? (
                  <View className="flex-row items-center justify-end gap-1 pt-1">
                    <Text className="font-semibold text-[11px] text-primary">
                      Xem chi tiết
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={13}
                      color="#C65A3A"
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
