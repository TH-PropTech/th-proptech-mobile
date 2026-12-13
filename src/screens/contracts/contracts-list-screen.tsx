import { useCallback, useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, useFocusEffect, type Href } from 'expo-router'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { Badge } from '@/shared/ui/badge'
import { Skeleton } from '@/shared/ui/skeleton'
import { themeColors } from '@/shared/config/theme'
import { formatDate, formatVnd } from '@/shared/lib/format'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import { ASSISTANT_FAB_CLEARANCE } from '@/screens/assistant/assistant-fab'
import {
  getMobileContracts,
  type MobileContract,
} from '@/features/contracts/api/contracts-api'
import {
  displayOrNotUpdated,
  getContractStatusLabel,
  getContractStatusTone,
  groupContracts,
} from '@/features/contracts/lib/contract-labels'

const ACTION_NEEDED_STATUSES = new Set([
  'awaiting-signature',
  'fully-signed-pending-deposit',
  'deposit-pending',
  'deposit-paid',
])

function contractNeedsAction(item: MobileContract): boolean {
  if (ACTION_NEEDED_STATUSES.has(item.status)) return true
  return Boolean(item.flow?.nextActions?.some(action => action.enabled))
}

function ContractCard({ item }: { item: MobileContract }): React.ReactElement {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push(`/contracts/${encodeURIComponent(item._id)}` as Href)
      }
      className="gap-2 rounded-2xl border border-border bg-surface p-4 active:bg-surface-muted"
    >
      <View className="flex-row items-start justify-between gap-2">
        <Text numberOfLines={2} className="flex-1 font-bold text-sm text-fg">
          {displayOrNotUpdated(item.propertyTitle)}
        </Text>
        <Ionicons name="chevron-forward" size={18} color={themeColors.subtle} />
      </View>
      <Text className="text-xs text-muted">
        {`${item.contractCode} · Thuê ${formatVnd(item.monthlyRent)}/tháng`}
      </Text>
      {item.endDate ? (
        <Text className="text-xs text-muted">
          {`Hết hạn: ${formatDate(item.endDate)}`}
        </Text>
      ) : null}
      <Badge variant={getContractStatusTone(item.status)}>
        {getContractStatusLabel(item.status)}
      </Badge>
    </Pressable>
  )
}

function ContractsListSkeleton(): React.ReactElement {
  return (
    <View className="gap-3" accessibilityLabel="Đang tải danh sách hợp đồng">
      {[0, 1, 2].map(idx => (
        <View
          key={idx}
          className="gap-2.5 rounded-2xl border border-border bg-surface p-4"
        >
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-5 w-24 rounded-full" />
        </View>
      ))}
    </View>
  )
}

export function ContractsListScreen(): React.ReactElement {
  const [items, setItems] = useState<MobileContract[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const hasItemsRef = useRef(false)

  const load = useCallback(async (): Promise<void> => {
    if (!hasItemsRef.current) {
      setLoading(true)
    }
    setError(null)
    try {
      const next = await getMobileContracts()
      hasItemsRef.current = next.length > 0
      setItems(next)
    } catch {
      setError('Không thể tải danh sách hợp đồng. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }, [])

  // Tải lại mỗi khi quay về màn này (vừa hủy/ký ở màn chi tiết thì danh sách phải đúng).
  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load])
  )

  const refreshControl = usePullRefresh(load)
  const { active, finished } = groupContracts(items)
  const needsAction = active.filter(contractNeedsAction)
  const otherActive = active.filter(item => !contractNeedsAction(item))
  const sections = [
    { title: 'Cần bạn xử lý', data: needsAction },
    { title: 'Đang xử lý', data: otherActive },
    { title: 'Đã kết thúc', data: finished },
  ].filter(section => section.data.length > 0)

  return (
    <Screen
      refreshControl={refreshControl}
      bottomPadding={40 + ASSISTANT_FAB_CLEARANCE}
    >
      <AppHeader title="Hợp đồng của tôi" showBack />
      {loading ? <ContractsListSkeleton /> : null}
      {error ? (
        <View className="gap-3 rounded-2xl border border-danger/30 bg-surface p-4">
          <Text className="text-xs text-danger-strong">{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void load()}
            className="min-h-[44px] justify-center rounded-xl bg-primary p-3"
          >
            <Text className="text-center text-xs font-bold text-on-primary">
              Thử lại
            </Text>
          </Pressable>
        </View>
      ) : null}
      {!loading && !error && items.length === 0 ? (
        <View className="gap-1.5 rounded-2xl border border-border bg-surface p-5">
          <Text className="font-semibold text-sm text-fg">
            Chưa có hợp đồng.
          </Text>
          <Text className="text-xs text-muted">
            Hợp đồng thuê căn hộ sẽ hiển thị tại đây sau khi được tạo.
          </Text>
        </View>
      ) : null}
      {sections.map(section => (
        <View key={section.title} className="gap-3">
          <Text className="font-bold text-xs uppercase tracking-wider text-muted">
            {section.title}
          </Text>
          {section.data.map(item => (
            <ContractCard key={item._id} item={item} />
          ))}
        </View>
      ))}
    </Screen>
  )
}
