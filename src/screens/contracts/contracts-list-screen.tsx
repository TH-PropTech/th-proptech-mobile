import { useCallback, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, useFocusEffect, type Href } from 'expo-router'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { Badge } from '@/shared/ui/badge'
import { formatCurrency } from '@/shared/lib/format'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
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
        <Ionicons name="chevron-forward" size={18} color="#A49389" />
      </View>
      <Text className="text-xs text-muted">
        {item.contractCode} · {formatCurrency(item.monthlyRent)}
      </Text>
      <Badge variant={getContractStatusTone(item.status)}>
        {getContractStatusLabel(item.status)}
      </Badge>
    </Pressable>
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
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : 'Không tải được hợp đồng.'
      )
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
  const sections = [
    { title: 'Đang xử lý', data: active },
    { title: 'Đã kết thúc', data: finished },
  ].filter(section => section.data.length > 0)

  return (
    <Screen refreshControl={refreshControl}>
      <AppHeader title="Hợp đồng của tôi" showBack />
      {loading ? <ActivityIndicator accessibilityLabel="Đang tải" /> : null}
      {error ? (
        <View className="gap-3 rounded-2xl border border-danger/30 bg-surface p-4">
          <Text className="text-xs text-danger">{error}</Text>
          <Pressable
            onPress={() => void load()}
            className="rounded-xl bg-primary p-3"
          >
            <Text className="text-center text-xs font-bold text-white">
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
