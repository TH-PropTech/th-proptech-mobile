import { useState } from 'react'
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native'
import type { HandoverCardModel } from './handover-state'
import {
  canConfirmHandover,
  canRecordHandover,
  canReportHandoverDiscrepancy,
  getHandoverCompletionLabel,
  hasOpenDiscrepancy,
} from './handover-state'
import { HandoverForm, type HandoverFormInput } from './HandoverForm'
import { downloadHandoverPdf } from '../api/handover-pdf-api'
import { NoteAction } from '@/features/contracts/components/NoteAction'
import { PdfShareButton } from '@/shared/ui/pdf-share-button'

export interface HandoverCardProps {
  settlementId: string
  role: 'tenant' | 'landlord'
  enabled: boolean
  handover: HandoverCardModel | null | undefined
  busy?: boolean
  onRecord?: (input: HandoverFormInput) => Promise<void>
  onConfirm?: () => void
  onReportDiscrepancy?: (note: string) => void
}

export function HandoverCard({
  settlementId,
  role,
  enabled,
  handover,
  busy = false,
  onRecord,
  onConfirm,
  onReportDiscrepancy,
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
      {(handover?.discrepancies ?? []).length > 0 ? (
        <View className="gap-1">
          <Text className="text-xs font-semibold text-fg">
            Phản hồi sai lệch
          </Text>
          {(handover?.discrepancies ?? []).map(item => (
            <Text
              key={`${item.at}-${item.revision}`}
              className="text-xs text-muted"
            >
              Bản {item.revision}: {item.note}
            </Text>
          ))}
          {hasOpenDiscrepancy(handover) && !completed ? (
            <Text className="text-xs text-warning">
              {role === 'landlord'
                ? 'Vui lòng sửa biên bản theo phản hồi để khách thuê xác nhận lại.'
                : 'Đã gửi phản hồi. Chờ chủ nhà sửa biên bản.'}
            </Text>
          ) : null}
        </View>
      ) : null}
      {completed ? (
        <View className="gap-2">
          <Text className="text-xs text-success">
            Bàn giao hoàn tất.{' '}
            {getHandoverCompletionLabel(handover?.completionReason)}
          </Text>
          <PdfShareButton
            label="Tải PDF biên bản"
            dialogTitle="Lưu hoặc chia sẻ biên bản bàn giao"
            fallbackError="Không tải được bản PDF biên bản bàn giao."
            download={() => downloadHandoverPdf(settlementId)}
          />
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
      {canReportHandoverDiscrepancy(role, handover) && onReportDiscrepancy ? (
        <NoteAction
          openLabel="Báo sai lệch"
          fieldLabel="Nội dung sai lệch"
          submitLabel="Gửi phản hồi"
          busy={busy}
          onSubmit={onReportDiscrepancy}
        />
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
