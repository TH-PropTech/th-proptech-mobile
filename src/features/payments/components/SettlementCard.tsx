import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { formatCurrency } from '@/shared/lib/format'
import type {
  SettlementCardModel,
  SettlementCardRole,
} from './settlement-state'
import {
  canTenantPaySettlement,
  settlementLineLabel,
  settlementStatusLabel,
} from './settlement-state'

export interface SettlementCardProps {
  role: SettlementCardRole
  settlement: SettlementCardModel
  busy?: boolean
  onPay?: () => void
  onRefresh?: () => void
}

export function SettlementCard({
  role,
  settlement,
  busy = false,
  onPay,
  onRefresh,
}: SettlementCardProps): React.ReactElement {
  // Không có khoản nào phải trả ở bước nhận nhà: chỉ còn biên bản bàn giao nên không hiện thẻ thanh toán.
  if (settlement.lines.length === 0) return <></>
  const canPay = canTenantPaySettlement(role, settlement.status)
  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-1">
          <Text className="text-sm font-bold text-fg">
            Thanh toán khi nhận nhà
          </Text>
          <Text className="text-xs text-muted">
            Hạn: {new Date(settlement.dueAt).toLocaleDateString('vi-VN')}
          </Text>
        </View>
        <Text className="rounded-full bg-surface-muted px-2 py-1 text-[10px] font-bold text-muted">
          {settlementStatusLabel(settlement.status)}
        </Text>
      </View>
      <Text className="text-base font-bold text-fg">
        {formatCurrency(settlement.total)}
      </Text>
      <View className="gap-1">
        {settlement.lines.map(line => (
          <Text key={line.kind} className="text-xs text-muted">
            {settlementLineLabel(line.kind)}: {formatCurrency(line.amount)}
          </Text>
        ))}
      </View>
      {canPay && onPay ? (
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={onPay}
          className="min-h-11 items-center justify-center rounded-xl bg-primary px-4 disabled:opacity-50"
        >
          {busy ? (
            <ActivityIndicator />
          ) : (
            <Text className="text-xs font-bold text-on-primary">
              Thanh toán
            </Text>
          )}
        </Pressable>
      ) : null}
      {onRefresh ? (
        <Pressable
          accessibilityRole="button"
          onPress={onRefresh}
          className="items-center py-1"
        >
          <Text className="text-xs font-semibold text-primary">
            Tải lại trạng thái
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}
