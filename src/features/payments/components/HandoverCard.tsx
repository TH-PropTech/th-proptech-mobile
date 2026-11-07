import { useState } from 'react'
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native'
import type { HandoverCardModel } from './handover-state'
import { canConfirmHandover, canRecordHandover } from './handover-state'
import { HandoverForm, type HandoverFormInput } from './HandoverForm'

export interface HandoverCardProps {
  role: 'tenant' | 'landlord'
  enabled: boolean
  handover: HandoverCardModel | null | undefined
  busy?: boolean
  onRecord?: (input: HandoverFormInput) => Promise<void>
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
  const [formOpen, setFormOpen] = useState(false)
  const photos = [
    ...(handover?.meterPhotos?.electricity ?? []),
    ...(handover?.meterPhotos?.water ?? []),
  ]
  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-sm font-bold text-fg">Biên bản bàn giao</Text>
        <Text className="text-[10px] font-semibold text-muted">
          {completed ? 'Đã xác nhận' : enabled ? 'Đang chờ' : 'Chưa mở'}
        </Text>
      </View>
      <Text className="text-xs text-muted">
        Phiên bản {handover?.revision ?? 0}. Hai bên xác nhận cùng một mã xác
        thực nội dung biên bản.
      </Text>
      {handover?.handoverHash ? (
        <Text selectable className="font-mono text-[10px] text-muted">
          Mã xác thực nội dung: {handover.handoverHash}
        </Text>
      ) : null}
      {photos.length > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          {photos.map(uri => (
            <Image
              key={uri}
              source={{ uri }}
              accessibilityLabel="Ảnh công tơ"
              style={{ width: 64, height: 64, borderRadius: 8 }}
            />
          ))}
        </View>
      ) : null}
      {canRecordHandover(role, enabled, handover) && onRecord ? (
        formOpen ? (
          <HandoverForm
            busy={busy}
            onSubmit={async input => {
              await onRecord(input)
              setFormOpen(false)
            }}
          />
        ) : (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => setFormOpen(true)}
            className="min-h-11 items-center justify-center rounded-xl bg-accent px-4 disabled:opacity-50"
          >
            <Text className="text-xs font-bold text-on-primary">
              Ghi biên bản bàn giao
            </Text>
          </Pressable>
        )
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
