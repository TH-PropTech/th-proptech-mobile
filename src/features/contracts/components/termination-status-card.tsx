import React, { useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { File, Paths } from 'expo-file-system'
import { describeSaveResult, saveFileToDevice } from '@/shared/lib/save-file'
import { themeColors } from '@/shared/config/theme'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { HelpTip } from '@/shared/ui/help-tip'
import { CONTRACT_HELP } from '../lib/contract-help'
import {
  downloadTerminationPdf,
  type TerminationGround,
  type TerminationRequest,
} from '../api/termination-api'
import {
  daysUntil,
  formatTerminationDate,
  getTerminationModeLabel,
  getTerminationResponseLabel,
  getTerminationRoleLabel,
  getTerminationStatusLabel,
  resolveGroundDisplay,
  TERMINATION_NOTE_MAX,
} from '../lib/termination-labels'

export interface TerminationStatusCardProps {
  contractId: string
  request: TerminationRequest
  grounds?: TerminationGround[] | undefined
  currentUserId?: string | undefined
  userRole?: 'tenant' | 'landlord' | undefined
  onAccept?: ((requestId: string) => Promise<boolean>) | undefined
  onReject?: ((requestId: string, note: string) => Promise<boolean>) | undefined
  onCancel?: ((requestId: string) => Promise<boolean>) | undefined
  onAcknowledge?: ((requestId: string) => Promise<boolean>) | undefined
  onObject?: ((requestId: string, note: string) => Promise<boolean>) | undefined
  onDownloadPdf?:
    | ((contractId: string, requestId: string) => Promise<void>)
    | undefined
  busy?: boolean | undefined
}

type InlineAction = 'reject' | 'object' | null

export function TerminationStatusCard({
  contractId,
  request,
  grounds,
  currentUserId,
  userRole,
  onAccept,
  onReject,
  onCancel,
  onAcknowledge,
  onObject,
  onDownloadPdf,
  busy = false,
}: TerminationStatusCardProps): React.ReactElement {
  const [inlineAction, setInlineAction] = useState<InlineAction>(null)
  const [note, setNote] = useState<string>('')
  const [actionError, setActionError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState<boolean>(false)
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null)

  const isCounterparty =
    (currentUserId && request.counterpartyId === currentUserId) ||
    (userRole && userRole !== request.initiatorRole)
  const isInitiator =
    (currentUserId && request.initiatorId === currentUserId) ||
    (userRole && userRole === request.initiatorRole)

  const daysLeft = daysUntil(request.effectiveDate, new Date())
  const groundDisplay = resolveGroundDisplay(request.groundCode, grounds)

  const handleConfirmInline = async (): Promise<void> => {
    setActionError(null)
    const trimmed = note.trim()
    if (!trimmed) {
      setActionError('Vui lòng nhập lý do / ghi chú.')
      return
    }
    if (inlineAction === 'reject' && onReject) {
      const ok = await onReject(request._id, trimmed)
      if (ok) {
        setInlineAction(null)
        setNote('')
      }
    } else if (inlineAction === 'object' && onObject) {
      const ok = await onObject(request._id, trimmed)
      if (ok) {
        setInlineAction(null)
        setNote('')
      }
    }
  }

  const handleDownload = async (): Promise<void> => {
    if (downloading) return
    setDownloading(true)
    setDownloadMsg(null)
    setActionError(null)
    try {
      if (onDownloadPdf) {
        await onDownloadPdf(contractId, request._id)
        setDownloadMsg('Đã hoàn tất tải văn bản.')
        return
      }
      const blob = await downloadTerminationPdf(contractId, request._id)
      const filename = `termination-${contractId}-${request._id}.pdf`
      const bytes = new Uint8Array(await blob.arrayBuffer())
      const file = new File(Paths.cache, filename)
      file.create({ overwrite: true })
      file.write(bytes)
      const result = await saveFileToDevice(
        file.uri,
        filename,
        'application/pdf',
        'Tải văn bản chấm dứt hợp đồng'
      )
      setDownloadMsg(describeSaveResult(result, filename))
    } catch (cause: unknown) {
      setActionError(
        cause instanceof Error ? cause.message : 'Không tải được văn bản PDF.'
      )
    } finally {
      setDownloading(false)
    }
  }

  const getBadgeVariant = ():
    | 'primary'
    | 'success'
    | 'danger'
    | 'warning'
    | 'muted' => {
    if (request.status === 'effective') return 'danger'
    if (request.status === 'accepted' || request.status === 'delivered')
      return 'warning'
    if (request.status === 'rejected' || request.status === 'cancelled')
      return 'muted'
    return 'primary'
  }

  return (
    <Card className="gap-3 border-warning/40 bg-surface">
      {/* Header */}
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <View className="flex-row items-center gap-1.5">
            <Ionicons
              name="alert-circle"
              size={16}
              color={themeColors.primary}
            />
            <Text className="text-[11px] font-bold uppercase tracking-wider text-muted">
              {getTerminationModeLabel(request.mode)}
            </Text>
            <HelpTip entry={CONTRACT_HELP.termination} />
          </View>
          <Text className="mt-1 font-display text-base font-bold text-fg">
            Ngày hiệu lực: {formatTerminationDate(request.effectiveDate)}
          </Text>
          <Text className="text-xs font-semibold text-primary">
            {daysLeft === 0
              ? 'Hôm nay là ngày có hiệu lực'
              : `Còn ${daysLeft} ngày nữa`}
          </Text>
        </View>

        <Badge variant={getBadgeVariant()}>
          {getTerminationStatusLabel(request.status)}
        </Badge>
      </View>

      {/* Details Section */}
      <View className="gap-2 rounded-xl border border-border bg-surface-muted p-3">
        <View>
          <Text className="text-[11px] font-bold text-muted">
            Căn cứ chấm dứt:
          </Text>
          <Text className="text-xs font-bold text-fg mt-0.5">
            {groundDisplay.citation}
          </Text>
          <Text className="text-xs text-muted leading-4">
            {groundDisplay.description}
          </Text>
        </View>

        <View className="border-t border-border/50 pt-2">
          <Text className="text-[11px] font-bold text-muted">
            Người khởi tạo ({getTerminationRoleLabel(request.initiatorRole)}):
          </Text>
          <Text className="text-xs text-fg mt-0.5">{request.reason}</Text>
        </View>

        {request.response ? (
          <View className="border-t border-border/50 pt-2">
            <Text className="text-[11px] font-bold text-muted">
              Phản hồi từ bên nhận:
            </Text>
            <Text className="text-xs font-semibold text-fg mt-0.5">
              {getTerminationResponseLabel(request.response.kind)}
            </Text>
            {request.response.note ? (
              <Text className="text-xs text-muted italic mt-0.5">
                Ghi chú: {request.response.note}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Inline Feedback Form for Reject or Object */}
      {inlineAction ? (
        <View className="gap-2 rounded-xl border border-border bg-surface p-3">
          <Text className="text-xs font-bold text-fg">
            {inlineAction === 'reject'
              ? 'Nhập lý do từ chối thỏa thuận:'
              : 'Nhập ghi chú phản đối thông báo:'}
          </Text>
          <TextInput
            placeholder="Nhập nội dung phản hồi..."
            value={note}
            onChangeText={setNote}
            multiline
            maxLength={TERMINATION_NOTE_MAX}
            className="min-h-16 rounded-lg border border-border p-2 text-xs text-fg"
          />
          {actionError ? (
            <Text className="text-xs text-danger">{actionError}</Text>
          ) : null}
          <View className="flex-row gap-2">
            <Button
              variant="secondary"
              onPress={() => {
                setInlineAction(null)
                setNote('')
                setActionError(null)
              }}
              disabled={busy}
              className="flex-1"
              accessibilityLabel="Hủy phản hồi"
            >
              Hủy
            </Button>
            <Button
              variant="primary"
              onPress={() => void handleConfirmInline()}
              loading={busy}
              disabled={busy}
              className="flex-1"
              accessibilityLabel="Gửi phản hồi"
            >
              Xác nhận
            </Button>
          </View>
        </View>
      ) : null}

      {/* Error or Download Status message */}
      {actionError && !inlineAction ? (
        <Text className="text-xs text-danger">{actionError}</Text>
      ) : null}
      {downloadMsg ? (
        <Text className="text-xs text-success">{downloadMsg}</Text>
      ) : null}

      {/* Action Buttons */}
      {!inlineAction ? (
        <View className="gap-2 pt-1">
          {/* Agreement pending counterparty */}
          {request.mode === 'agreement' &&
          request.status === 'pending-counterparty' ? (
            <>
              {isCounterparty ? (
                <View className="flex-row gap-2">
                  <Button
                    variant="primary"
                    onPress={() => void onAccept?.(request._id)}
                    loading={busy}
                    disabled={busy}
                    className="flex-1"
                    accessibilityLabel="Đồng ý chấm dứt"
                    icon={
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={16}
                        color={themeColors.onPrimary}
                      />
                    }
                  >
                    Đồng ý
                  </Button>
                  <Button
                    variant="secondary"
                    onPress={() => setInlineAction('reject')}
                    disabled={busy}
                    className="flex-1"
                    accessibilityLabel="Từ chối chấm dứt"
                    icon={
                      <Ionicons
                        name="close-circle-outline"
                        size={16}
                        color={themeColors.fg}
                      />
                    }
                  >
                    Từ chối
                  </Button>
                </View>
              ) : null}

              {isInitiator ? (
                <Button
                  variant="secondary"
                  onPress={() => void onCancel?.(request._id)}
                  loading={busy}
                  disabled={busy}
                  accessibilityLabel="Thu hồi đề nghị chấm dứt"
                  icon={
                    <Ionicons
                      name="arrow-undo-outline"
                      size={16}
                      color={themeColors.fg}
                    />
                  }
                >
                  Thu hồi đề nghị
                </Button>
              ) : null}
            </>
          ) : null}

          {/* Người gửi thu hồi thông báo đơn phương khi bên kia chưa phản hồi */}
          {request.mode === 'unilateral' &&
          request.status === 'delivered' &&
          isInitiator &&
          !request.response ? (
            <Button
              variant="secondary"
              onPress={() => void onCancel?.(request._id)}
              loading={busy}
              disabled={busy}
              accessibilityLabel="Thu hồi thông báo chấm dứt"
              icon={
                <Ionicons
                  name="arrow-undo-outline"
                  size={16}
                  color={themeColors.fg}
                />
              }
            >
              Thu hồi thông báo
            </Button>
          ) : null}

          {/* Unilateral delivered without counterparty response */}
          {request.mode === 'unilateral' &&
          request.status === 'delivered' &&
          isCounterparty &&
          !request.response ? (
            <View className="flex-row gap-2">
              <Button
                variant="secondary"
                onPress={() => void onAcknowledge?.(request._id)}
                loading={busy}
                disabled={busy}
                className="flex-1"
                accessibilityLabel="Đã nhận thông báo"
                icon={
                  <Ionicons
                    name="checkmark-done-outline"
                    size={16}
                    color={themeColors.fg}
                  />
                }
              >
                Đã nhận
              </Button>
              <Button
                variant="secondary"
                onPress={() => setInlineAction('object')}
                disabled={busy}
                className="flex-1"
                accessibilityLabel="Phản đối thông báo"
                icon={
                  <Ionicons
                    name="hand-left-outline"
                    size={16}
                    color={themeColors.danger}
                  />
                }
              >
                Phản đối
              </Button>
            </View>
          ) : null}

          {/* PDF Download Action */}
          <Button
            variant="secondary"
            onPress={() => void handleDownload()}
            loading={downloading}
            disabled={downloading || busy}
            accessibilityLabel="Tải văn bản chấm dứt PDF"
            icon={
              <Ionicons
                name="download-outline"
                size={16}
                color={themeColors.fg}
              />
            }
          >
            {downloading ? 'Đang tải…' : 'Tải văn bản chấm dứt (PDF)'}
          </Button>
        </View>
      ) : null}
    </Card>
  )
}
