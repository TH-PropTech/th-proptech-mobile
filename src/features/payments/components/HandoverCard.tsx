import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import type { HandoverCardModel } from './handover-state'
import { canConfirmHandover, canRecordHandover } from './handover-state'

export interface HandoverCardProps {
  role: 'tenant' | 'landlord'
  enabled: boolean
  handover: HandoverCardModel | null | undefined
  busy?: boolean
  onRecord?: () => void
  onConfirm?: () => void
}

export function HandoverCard({
  role,
  enabled,
  handover,
  busy = false,
  onRecord,
  onConfirm,
}: HandoverCardProps): React.ReactElement {
  const completed = Boolean(handover?.completedAt)
  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-sm font-bold text-fg">Biên bản bàn giao</Text>
        <Text className="text-[10px] font-semibold text-muted">
          {completed ? 'Đã xác nhận' : enabled ? 'Đang chờ' : 'Chưa mở'}
        </Text>
      </View>
      <Text className="text-xs text-muted">
        Phiên bản {handover?.revision ?? 0}. Hai bên xác nhận cùng một mã băm
        biên bản.
      </Text>
      {handover?.handoverHash ? (
        <Text selectable className="font-mono text-[10px] text-muted">
          Hash: {handover.handoverHash}
        </Text>
      ) : null}
      {canRecordHandover(role, enabled, handover) && onRecord ? (
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={onRecord}
          className="min-h-11 items-center justify-center rounded-xl bg-accent px-4 disabled:opacity-50"
        >
          {busy ? (
            <ActivityIndicator />
          ) : (
            <Text className="text-xs font-bold text-on-primary">
              Ghi biên bản bàn giao
            </Text>
          )}
        </Pressable>
      ) : null}
      {canConfirmHandover(role, handover) && onConfirm ? (
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={onConfirm}
          className="min-h-11 items-center justify-center rounded-xl bg-primary px-4 disabled:opacity-50"
        >
          {busy ? (
            <ActivityIndicator />
          ) : (
            <Text className="text-xs font-bold text-on-primary">
              Xác nhận bàn giao
            </Text>
          )}
        </Pressable>
      ) : null}
    </View>
  )
}
