import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { router, useFocusEffect, type Href } from 'expo-router'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import {
  getMobileContracts,
  type MobileContract,
} from '@/features/contracts/api/contracts-api'
import {
  displayOrNotUpdated,
  getContractStatusLabel,
} from '@/features/contracts/lib/contract-labels'

export function ContractsListScreen(): React.ReactElement {
  const [items, setItems] = useState<MobileContract[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      setItems(await getMobileContracts())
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

  return (
    <Screen refreshControl={refreshControl}>
      <AppHeader title="Hợp đồng của tôi" />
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
        <Text className="text-xs text-muted">Chưa có hợp đồng.</Text>
      ) : null}
      {items.map(item => (
        <Pressable
          key={item._id}
          accessibilityRole="button"
          onPress={() =>
            router.push(`/contracts/${encodeURIComponent(item._id)}` as Href)
          }
          className="gap-2 rounded-2xl border border-border bg-surface p-4"
        >
          <Text className="font-bold text-sm text-fg">
            {displayOrNotUpdated(item.propertyTitle)}
          </Text>
          <Text className="text-xs font-semibold text-primary">
            {getContractStatusLabel(item.status)}
          </Text>
        </Pressable>
      ))}
    </Screen>
  )
}
