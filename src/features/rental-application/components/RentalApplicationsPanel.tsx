import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native'
import { themeColors } from '@/shared/config/theme'
import {
  getRentalApplicationsMobile,
  resolveApartmentTitles,
  respondRentalApplicationMobile,
  type MobileRentalApplication,
} from '../api/rental-application-api'
import { paginate } from './paginate'
import { resolveContractHandoffId } from './rental-application-handoff'
import { describeRentalApplication } from './rental-application-view'

export function RentalApplicationsPanel({
  mode,
  filterStatus = 'all',
}: {
  mode: 'tenant' | 'landlord'
  filterStatus?: 'pending' | 'closed' | 'all'
}): React.ReactElement {
  const [items, setItems] = useState<MobileRentalApplication[]>([])
  const [titles, setTitles] = useState<Record<string, string | null>>({})
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const loadToken = useRef(0)

  const load = useCallback(async (): Promise<void> => {
    const token = ++loadToken.current
    setLoading(true)
    setError(null)
    try {
      const loaded = await getRentalApplicationsMobile(mode)
      if (token !== loadToken.current) return
      setItems(loaded)
      setLoading(false)
      // Đơn hiện ngay; tên căn hộ điền dần khi từng request về.
      const ids = [...new Set(loaded.map(item => item.apartmentId))]
      await resolveApartmentTitles(ids, next => {
        if (token === loadToken.current) setTitles(next)
      })
    } catch (loadError) {
      if (token !== loadToken.current) return
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Không tải được đơn thuê'
      )
      setLoading(false)
    }
  }, [mode])

  useEffect(() => {
    void load()
  }, [load])

  const filteredItems = items.filter(item => {
    if (filterStatus === 'pending') {
      return (
        item.status === 'pending' ||
        (item.status === 'accepted' &&
          !resolveContractHandoffId(item.contractId))
      )
    }
    if (filterStatus === 'closed') {
      return (
        item.status === 'rejected' ||
        (item.status === 'accepted' &&
          Boolean(resolveContractHandoffId(item.contractId)))
      )
    }
    return true
  })

  const view = paginate(filteredItems, pageNumber)

  const respond = async (
    item: MobileRentalApplication,
    status: 'accepted' | 'rejected'
  ): Promise<void> => {
    const reason = reasons[item._id]?.trim()
    if (!reason) {
      setError('Cần nhập mã lý do trước khi quyết định.')
      return
    }
    setSavingId(item._id)
    setError(null)
    try {
      await respondRentalApplicationMobile(item._id, status, reason)
      await load()
    } catch (responseError) {
      setError(
        responseError instanceof Error
          ? responseError.message
          : 'Không thể cập nhật đơn thuê'
      )
    } finally {
      setSavingId(null)
    }
  }

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-center gap-2">
        <Ionicons
          name="document-attach-outline"
          size={18}
          color={themeColors.primary}
        />
        <Text className="font-display text-base font-bold text-fg">
          {mode === 'tenant' ? 'Đơn thuê của tôi' : 'Đơn thuê đã nhận'}
        </Text>
      </View>
      {loading ? <ActivityIndicator color={themeColors.primary} /> : null}
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      {!loading && !error && filteredItems.length === 0 ? (
        <Text className="text-xs text-muted">
          {filterStatus === 'pending'
            ? 'Không có đơn thuê nào đang chờ duyệt.'
            : filterStatus === 'closed'
              ? 'Không có đơn thuê nào đã kết thúc.'
              : 'Chưa có đơn thuê.'}
        </Text>
      ) : null}
      {view.items.map(item => {
        const card = describeRentalApplication(item, titles)
        return (
          <View
            key={item._id}
            className="gap-2 rounded-xl bg-surface-muted p-3"
          >
            <View className="flex-row items-center justify-between gap-2">
              <Text className="flex-1 text-sm font-semibold text-fg">
                {card.name}
              </Text>
              <Text className="shrink-0 text-xs font-bold text-primary">
                {card.statusLabel}
              </Text>
            </View>
            <Text className="text-xs text-muted">{card.summary}</Text>
            {resolveContractHandoffId(item.contractId) ? (
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push(
                    `/contracts/${encodeURIComponent(resolveContractHandoffId(item.contractId) ?? '')}` as Href
                  )
                }
                className="rounded-lg border border-primary/30 bg-primary-soft p-2.5"
              >
                <Text className="text-center text-xs font-bold text-primary">
                  Mở hợp đồng
                </Text>
              </Pressable>
            ) : null}
            {item.packageSnapshot?.durationMonths === 1 ? (
              <View
                accessibilityLabel="Hợp đồng legacy một tháng chỉ đọc"
                className="flex-row items-center gap-1"
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={14}
                  color={themeColors.muted}
                />
                <Text className="text-xs text-muted">
                  Hợp đồng legacy chỉ đọc; không thể dùng lại cho đơn mới.
                </Text>
              </View>
            ) : null}
            {mode === 'landlord' && item.status === 'pending' ? (
              <>
                <TextInput
                  value={reasons[item._id] ?? ''}
                  placeholder="Mã lý do quyết định"
                  placeholderTextColor={themeColors.muted}
                  onChangeText={value =>
                    setReasons(current => ({ ...current, [item._id]: value }))
                  }
                  className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-fg"
                />
                <View className="flex-row gap-2">
                  <DecisionButton
                    label="Từ chối"
                    disabled={savingId === item._id}
                    onPress={() => void respond(item, 'rejected')}
                  />
                  <DecisionButton
                    label="Chấp nhận"
                    primary
                    disabled={savingId === item._id}
                    onPress={() => void respond(item, 'accepted')}
                  />
                </View>
              </>
            ) : null}
          </View>
        )
      })}
      {view.totalPages > 1 ? (
        <View className="flex-row items-center justify-between pt-1">
          <PageButton
            label="Trước"
            disabled={view.page <= 1}
            onPress={() => setPageNumber(view.page - 1)}
          />
          <Text className="text-xs text-muted">
            Trang {view.page}/{view.totalPages} · {items.length} đơn
          </Text>
          <PageButton
            label="Sau"
            disabled={view.page >= view.totalPages}
            onPress={() => setPageNumber(view.page + 1)}
          />
        </View>
      ) : null}
    </View>
  )
}

function PageButton({
  label,
  disabled,
  onPress,
}: {
  label: string
  disabled: boolean
  onPress: () => void
}): React.ReactElement {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className="min-h-11 min-w-20 items-center justify-center rounded-lg border border-border bg-surface px-3 disabled:opacity-40"
    >
      <Text className="text-xs font-bold text-fg">{label}</Text>
    </Pressable>
  )
}

function DecisionButton({
  label,
  primary = false,
  disabled,
  onPress,
}: {
  label: string
  primary?: boolean
  disabled: boolean
  onPress: () => void
}): React.ReactElement {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className={`min-h-11 flex-1 items-center justify-center rounded-lg px-3 disabled:opacity-50 ${
        primary ? 'bg-primary' : 'border border-border bg-surface'
      }`}
    >
      <Text
        className={`text-xs font-bold ${primary ? 'text-on-primary' : 'text-fg'}`}
      >
        {label}
      </Text>
    </Pressable>
  )
}
