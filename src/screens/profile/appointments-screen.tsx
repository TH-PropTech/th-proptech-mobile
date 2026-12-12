import React, { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Modal,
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
import { Button } from '@/shared/ui/button'
import { useApp } from '@/hooks/use-app'
import { canSwitchRole } from '@/domain/role'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import { themeColors } from '@/shared/config/theme'
import {
  approveBooking,
  cancelBooking,
  completeBooking,
  fetchAppointments,
  rejectBooking,
  type AppointmentFilterStatus,
  type AppointmentStatus,
  type AppointmentStatusCounts,
  type MobileAppointment,
} from '@/features/appointments/api/appointments-api'

const FILTER_TABS: { key: AppointmentFilterStatus; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'confirmed', label: 'Đã xác nhận' },
  { key: 'rejected', label: 'Bị từ chối' },
  { key: 'cancelled', label: 'Đã hủy' },
  { key: 'completed', label: 'Hoàn thành' },
]

const STATUS_BADGE: Record<
  AppointmentStatus,
  { label: string; bgClass: string; textClass: string }
> = {
  pending: {
    label: 'Chờ duyệt',
    bgClass: 'bg-warning-soft border-warning/30',
    textClass: 'text-warning',
  },
  confirmed: {
    label: 'Đã xác nhận',
    bgClass: 'bg-success-soft border-success/30',
    textClass: 'text-success',
  },
  rejected: {
    label: 'Bị từ chối',
    bgClass: 'bg-danger-soft border-danger/30',
    textClass: 'text-danger',
  },
  cancelled: {
    label: 'Đã hủy',
    bgClass: 'bg-surface-muted border-border',
    textClass: 'text-muted',
  },
  completed: {
    label: 'Hoàn thành',
    bgClass: 'bg-primary-soft border-primary/30',
    textClass: 'text-primary',
  },
}

const EMPTY_COUNTS: AppointmentStatusCounts = {
  pending: 0,
  confirmed: 0,
  rejected: 0,
  cancelled: 0,
  completed: 0,
}

function formatVisitAt(visitAt: string): string {
  if (!visitAt) return 'Chưa cập nhật'
  const date = new Date(visitAt)
  if (Number.isNaN(date.getTime())) return visitAt
  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

export function AppointmentsScreen(): React.ReactElement {
  const { user, role, setRole } = useApp()
  const showRoleToggle = canSwitchRole(user)

  const [filter, setFilter] = useState<AppointmentFilterStatus>('all')
  const [items, setItems] = useState<MobileAppointment[]>([])
  const [counts, setCounts] = useState<AppointmentStatusCounts>(EMPTY_COUNTS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  const load = useCallback(async () => {
    setError(null)
    try {
      const res = await fetchAppointments(role, filter)
      setItems(res.items)
      setCounts(res.statusCounts)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể tải danh sách lịch hẹn.'
      )
    } finally {
      setLoading(false)
    }
  }, [role, filter])

  useFocusEffect(
    useCallback(() => {
      setLoading(true)
      void load()
    }, [load])
  )

  const refreshControl = usePullRefresh(load)

  const totalCount =
    counts.pending +
    counts.confirmed +
    counts.rejected +
    counts.cancelled +
    counts.completed

  const getTabCount = (key: AppointmentFilterStatus): number =>
    key === 'all' ? totalCount : counts[key]

  const runAction = async (
    id: string,
    action: () => Promise<void>,
    successMsg: string
  ) => {
    setBusyId(id)
    try {
      await action()
      Alert.alert('Thành công', successMsg)
      await load()
    } catch (err) {
      Alert.alert(
        'Không thể thực hiện',
        err instanceof Error ? err.message : 'Vui lòng thử lại sau.'
      )
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirmReject = async () => {
    const trimmed = rejectReason.trim()
    if (!trimmed) {
      Alert.alert('Lưu ý', 'Vui lòng nhập lý do từ chối lịch hẹn.')
      return
    }
    const targetId = rejectTargetId
    if (!targetId) return
    setRejectTargetId(null)
    setRejectReason('')
    await runAction(
      targetId,
      () => rejectBooking(targetId, trimmed),
      'Đã từ chối lịch hẹn.'
    )
  }

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5">
        <AppHeader
          title="Lịch hẹn xem nhà"
          showBack
          onBack={() => router.back()}
        />
      </View>

      {showRoleToggle ? (
        <View className="px-5 pb-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đổi vai trò đang xem"
            onPress={() => setRole(role === 'tenant' ? 'landlord' : 'tenant')}
            className="min-h-[44px] flex-row items-center justify-between rounded-xl border border-border bg-surface px-4 active:bg-surface-muted"
          >
            <Text className="font-semibold text-xs text-fg">
              Đang xem:{' '}
              {role === 'tenant' ? 'Khách đi thuê' : 'Chủ nhà cho thuê'}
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

      {/* Filter Chips */}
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
          {FILTER_TABS.map(tab => {
            const active = filter === tab.key
            const count = getTabCount(tab.key)
            return (
              <Pressable
                key={tab.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-full border min-h-[36px] flex-row items-center gap-1.5 ${
                  active
                    ? 'bg-primary-soft border-primary/40'
                    : 'bg-surface border-border'
                }`}
              >
                <Text
                  numberOfLines={1}
                  className={`text-xs font-semibold ${
                    active ? 'text-primary' : 'text-muted'
                  }`}
                >
                  {tab.label}
                </Text>
                <View
                  className={`px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-primary/15' : 'bg-surface-muted'
                  }`}
                >
                  <Text
                    className={`text-[10px] font-bold ${
                      active ? 'text-primary' : 'text-muted'
                    }`}
                  >
                    {count}
                  </Text>
                </View>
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
          paddingTop: 16,
          paddingBottom: 80,
          gap: 12,
        }}
        className="flex-1 bg-transparent"
      >
        {loading ? (
          <View className="py-12 items-center gap-3">
            <ActivityIndicator size="small" color={themeColors.primary} />
            <Text className="text-xs text-muted">Đang tải lịch hẹn...</Text>
          </View>
        ) : error ? (
          <View className="bg-white border border-danger/30 rounded-2xl p-5 items-center gap-3">
            <Ionicons name="alert-circle" size={28} color="#D9534F" />
            <Text className="text-xs text-center text-fg font-medium">
              {error}
            </Text>
            <Button onPress={() => void load()}>Thử lại</Button>
          </View>
        ) : items.length === 0 ? (
          <View className="bg-surface border border-border rounded-2xl p-6 items-center gap-2">
            <Ionicons
              name="calendar-outline"
              size={32}
              color={themeColors.muted}
            />
            <Text className="font-display font-bold text-sm text-fg">
              Chưa có lịch hẹn nào
            </Text>
            <Text className="text-xs text-muted text-center">
              {role === 'landlord'
                ? 'Khi khách đặt lịch xem căn hộ của bạn, yêu cầu sẽ hiển thị tại đây.'
                : 'Bạn có thể đặt lịch xem phòng trực tiếp từ chi tiết căn hộ.'}
            </Text>
          </View>
        ) : (
          items.map(apt => {
            const badge = STATUS_BADGE[apt.status]
            const counterpartyLabel =
              role === 'landlord' ? 'Khách thuê' : 'Chủ nhà'
            const counterpartyName =
              role === 'landlord'
                ? apt.tenantName || 'Chưa cập nhật'
                : apt.landlordName || 'Chưa cập nhật'
            const counterpartyPhone =
              role === 'landlord'
                ? apt.tenantPhone || 'Chưa cập nhật'
                : apt.landlordPhone || 'Chưa cập nhật'
            const isBusy = busyId === apt.id

            return (
              <View
                key={apt.id}
                className="bg-surface border border-border rounded-2xl p-4 gap-3"
              >
                <View className="flex-row items-start justify-between gap-2">
                  <Pressable
                    onPress={() => {
                      if (apt.apartmentId) {
                        router.push(`/properties/${apt.apartmentId}` as Href)
                      }
                    }}
                    className="flex-1"
                  >
                    <Text className="font-display font-bold text-sm text-fg">
                      {apt.apartmentTitle}
                    </Text>
                  </Pressable>
                  <View
                    className={`px-2.5 py-1 rounded-full border ${badge.bgClass}`}
                  >
                    <Text
                      numberOfLines={1}
                      className={`text-[10px] font-bold ${badge.textClass}`}
                    >
                      {badge.label}
                    </Text>
                  </View>
                </View>

                <View className="gap-1.5">
                  <View className="flex-row items-center gap-2">
                    <Ionicons
                      name="time-outline"
                      size={14}
                      color={themeColors.muted}
                    />
                    <Text className="text-xs text-fg font-medium">
                      {formatVisitAt(apt.visitAt)}
                    </Text>
                    <View className="px-2 py-0.5 rounded-full bg-surface-muted border border-border">
                      <Text className="text-[10px] font-semibold text-fg">
                        {apt.method === 'video' ? 'Video call' : 'Trực tiếp'}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center gap-2">
                    <Ionicons
                      name="person-outline"
                      size={14}
                      color={themeColors.muted}
                    />
                    <Text className="text-xs text-muted">
                      {counterpartyLabel}:{' '}
                      <Text className="text-fg font-semibold">
                        {counterpartyName}
                      </Text>
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2">
                    <Ionicons
                      name="call-outline"
                      size={14}
                      color={themeColors.muted}
                    />
                    <Text className="text-xs text-muted">
                      SĐT:{' '}
                      <Text className="text-fg font-semibold">
                        {counterpartyPhone}
                      </Text>
                    </Text>
                  </View>
                </View>

                {apt.note ? (
                  <View className="bg-surface-muted rounded-xl p-2.5 border border-border/60">
                    <Text className="text-xs text-muted">
                      Ghi chú: <Text className="text-fg">{apt.note}</Text>
                    </Text>
                  </View>
                ) : null}

                {apt.status === 'rejected' ? (
                  <View className="bg-danger-soft/40 rounded-xl p-2.5 border border-danger/20">
                    <Text className="text-xs text-danger">
                      Lý do từ chối:{' '}
                      {apt.rejectedReason?.trim() || 'Không có lý do cụ thể'}
                    </Text>
                  </View>
                ) : null}

                {role === 'tenant' &&
                  (apt.status === 'pending' || apt.status === 'confirmed') && (
                    <Button
                      variant="secondary"
                      disabled={isBusy}
                      onPress={() =>
                        void runAction(
                          apt.id,
                          () => cancelBooking(apt.id),
                          'Đã hủy lịch hẹn xem nhà.'
                        )
                      }
                    >
                      {isBusy ? 'Đang xử lý...' : 'Hủy lịch'}
                    </Button>
                  )}

                {role === 'landlord' && apt.status === 'pending' && (
                  <View className="flex-row gap-2.5">
                    <Button
                      className="flex-1"
                      variant="secondary"
                      disabled={isBusy}
                      onPress={() => setRejectTargetId(apt.id)}
                    >
                      Từ chối
                    </Button>
                    <Button
                      className="flex-1"
                      disabled={isBusy}
                      onPress={() =>
                        void runAction(
                          apt.id,
                          () => approveBooking(apt.id),
                          'Đã xác nhận lịch hẹn.'
                        )
                      }
                    >
                      {isBusy ? 'Đang xử lý...' : 'Xác nhận'}
                    </Button>
                  </View>
                )}

                {role === 'landlord' && apt.status === 'confirmed' && (
                  <Button
                    disabled={isBusy}
                    onPress={() =>
                      void runAction(
                        apt.id,
                        () => completeBooking(apt.id),
                        'Đã đánh dấu lịch hẹn hoàn tất.'
                      )
                    }
                  >
                    {isBusy ? 'Đang xử lý...' : 'Đã xem phòng'}
                  </Button>
                )}
              </View>
            )
          })
        )}
      </ScrollView>

      <Modal
        visible={rejectTargetId !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setRejectTargetId(null)}
      >
        <View className="flex-1 bg-black/50 justify-center px-5">
          <View className="bg-surface rounded-2xl p-5 gap-3 border border-border">
            <Text className="font-display font-bold text-base text-fg">
              Từ chối lịch hẹn
            </Text>
            <Text className="text-xs text-muted">
              Vui lòng nhập lý do từ chối để khách thuê nắm được thông tin.
            </Text>
            <TextInput
              value={rejectReason}
              onChangeText={setRejectReason}
              placeholder="Ví dụ: Khung giờ này tôi bận đột xuất..."
              multiline
              numberOfLines={3}
              className="border border-border rounded-xl p-3 text-sm text-fg bg-white min-h-[80px]"
              textAlignVertical="top"
            />
            <View className="flex-row gap-3 mt-1">
              <Button
                className="flex-1"
                variant="secondary"
                onPress={() => {
                  setRejectTargetId(null)
                  setRejectReason('')
                }}
              >
                Hủy
              </Button>
              <Button
                className="flex-1"
                onPress={() => void handleConfirmReject()}
              >
                Xác nhận từ chối
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  )
}
