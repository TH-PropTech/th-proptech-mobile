import { useState } from 'react'
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { TextField } from '@/shared/ui/text-field'
import { themeColors } from '@/shared/config/theme'
import { formatCurrency } from '@/shared/lib/format'
import type { DepositStatement, MoveOutHandover } from '../api/move-out-api'
import {
  buildLineResponses,
  getConditionLabel,
  getHandoverStatusLabel,
  getMoveOutStageView,
  getStatementStatusLabel,
  isStatementDisputable,
  summarizeStatement,
  type ResponseDraft,
} from './move-out-state'
import { HandoverPdfButton } from './HandoverPdfButton'
import { TenantRefundWallet } from './RefundViaMocbank'
import type { MoveOutState } from './use-move-out'

const formatDate = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleDateString('vi-VN') : 'Chưa cập nhật'

const meterPhotoUrls = (handover: MoveOutHandover): string[] => [
  ...(handover.meterPhotos?.electricity ?? []),
  ...(handover.meterPhotos?.water ?? []),
]

/** Ai mở tranh chấp, lúc nào, lý do gì; hiện cho cả hai bên. */
function DisputeNotice({
  dispute,
}: {
  dispute: { by: string; note: string; at: string } | null | undefined
}): React.ReactElement | null {
  if (!dispute) return null
  return (
    <View className="gap-1 rounded-xl border border-danger p-3">
      <Text className="text-xs font-bold text-danger">
        Tranh chấp do {dispute.by === 'landlord' ? 'chủ nhà' : 'khách thuê'} mở
        ngày {formatDate(dispute.at)}
      </Text>
      <Text className="text-xs text-fg">Lý do: {dispute.note}</Text>
    </View>
  )
}

export function HandoverDetails({
  handover,
}: {
  handover: MoveOutHandover
}): React.ReactElement {
  return (
    <Card className="gap-2">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-sm font-bold text-fg">Biên bản trả nhà</Text>
        <Badge variant="muted">{getHandoverStatusLabel(handover.status)}</Badge>
      </View>
      <Text className="text-xs text-muted">
        Ngày trả nhà: {formatDate(handover.handedBackAt)} - Hạn phản hồi:{' '}
        {formatDate(handover.responseDueAt)}
      </Text>
      <Text className="text-xs text-fg">
        Số điện: {handover.meterReadings.electricity} - Số nước:{' '}
        {handover.meterReadings.water} - Chìa khóa: {handover.keyCount}
      </Text>
      {meterPhotoUrls(handover).length > 0 ? (
        <ScrollView horizontal>
          {meterPhotoUrls(handover).map(uri => (
            <Image
              key={uri}
              source={{ uri }}
              accessibilityLabel="Ảnh công tơ"
              style={{ width: 64, height: 64, borderRadius: 8, marginRight: 8 }}
            />
          ))}
        </ScrollView>
      ) : null}
      {handover.inventoryItems.map((item, index) => (
        <Text key={`${item.name}-${index}`} className="text-xs text-muted">
          {item.name} x{item.quantity}: {getConditionLabel(item.condition)}
          {item.note ? ` (${item.note})` : ''}
        </Text>
      ))}
      {handover.notes ? (
        <Text className="text-xs text-muted">Ghi chú: {handover.notes}</Text>
      ) : null}
      <DisputeNotice dispute={handover.dispute} />
    </Card>
  )
}

function NoteAction({
  label,
  placeholder,
  busy,
  variant,
  onSubmit,
}: {
  label: string
  placeholder: string
  busy: boolean
  variant: 'secondary' | 'danger'
  onSubmit: (note: string) => Promise<boolean>
}): React.ReactElement {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const submit = async (): Promise<void> => {
    if (await onSubmit(note.trim())) {
      setNote('')
      setOpen(false)
    }
  }
  if (!open) {
    return (
      <Button variant="secondary" onPress={() => setOpen(true)} disabled={busy}>
        {label}
      </Button>
    )
  }
  return (
    <View className="gap-2">
      <TextField
        label="Lý do"
        placeholder={placeholder}
        value={note}
        onChangeText={setNote}
        multiline
      />
      <Button
        variant={variant}
        disabled={busy || !note.trim()}
        loading={busy}
        onPress={() => void submit()}
      >
        {label}
      </Button>
    </View>
  )
}

function EvidencePhotos({
  urls,
}: {
  urls: string[]
}): React.ReactElement | null {
  if (urls.length === 0) return null
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View className="flex-row gap-2">
        {urls.map(url => (
          <Pressable
            key={url}
            accessibilityRole="imagebutton"
            accessibilityLabel="Mở ảnh chứng từ"
            onPress={() => void Linking.openURL(url)}
          >
            <Image
              source={{ uri: url }}
              accessibilityLabel="Ảnh chứng từ khoản khấu trừ"
              className="h-20 w-20 rounded-lg border border-border bg-surface-muted"
            />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  )
}

function StatementCard({
  statement,
  canRespond,
  busy,
  onRespond,
  localError,
}: {
  statement: DepositStatement
  canRespond: boolean
  busy: boolean
  onRespond: (draft: ResponseDraft) => void
  localError: string | null
}): React.ReactElement {
  const [draft, setDraft] = useState<ResponseDraft>({})
  const totals = summarizeStatement(statement)
  const setEntry = (
    id: string,
    entry: { decision?: 'accept' | 'reject'; note?: string }
  ): void => setDraft(prev => ({ ...prev, [id]: { ...prev[id], ...entry } }))

  return (
    <Card className="gap-3">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-sm font-bold text-fg">Bảng khấu trừ cọc</Text>
        <Badge variant="muted">
          {getStatementStatusLabel(statement.status)}
        </Badge>
      </View>
      <Text className="text-xs text-muted">
        Tiền cọc: {formatCurrency(statement.depositAmount)} - Khấu trừ:{' '}
        {formatCurrency(totals.totalDeduction)} - Còn lại:{' '}
        {formatCurrency(totals.payable)}
      </Text>
      {statement.lines.length === 0 ? (
        <Text className="text-xs text-muted">Không có khoản khấu trừ nào.</Text>
      ) : null}
      {statement.lines.map(line => {
        const response = line.tenantResponse
        const entry = draft[line.id]
        return (
          <View
            key={line.id}
            className="gap-2 rounded-xl border border-border p-3"
          >
            <View className="flex-row justify-between gap-3">
              <Text className="flex-1 text-xs font-semibold text-fg">
                {line.reason}
              </Text>
              <Text className="text-xs font-bold text-danger">
                -{formatCurrency(line.amount)}
              </Text>
            </View>
            <EvidencePhotos urls={line.evidenceUrls} />
            {response ? (
              <Text className="text-xs text-muted">
                Bạn đã{' '}
                {response.decision === 'accept' ? 'chấp nhận' : 'phản đối'}
                {response.note ? `: ${response.note}` : ''}
              </Text>
            ) : null}
            {canRespond && !response ? (
              <View className="gap-2">
                <View className="flex-row gap-2">
                  <View className="flex-1">
                    <Button
                      variant={
                        entry?.decision === 'accept' ? 'primary' : 'secondary'
                      }
                      onPress={() => setEntry(line.id, { decision: 'accept' })}
                    >
                      Chấp nhận
                    </Button>
                  </View>
                  <View className="flex-1">
                    <Button
                      variant={
                        entry?.decision === 'reject' ? 'danger' : 'secondary'
                      }
                      onPress={() => setEntry(line.id, { decision: 'reject' })}
                    >
                      Phản đối
                    </Button>
                  </View>
                </View>
                {entry?.decision === 'reject' ? (
                  <TextField
                    label="Lý do phản đối"
                    value={entry.note ?? ''}
                    onChangeText={note => setEntry(line.id, { note })}
                    multiline
                  />
                ) : null}
              </View>
            ) : null}
          </View>
        )
      })}
      <DisputeNotice dispute={statement.dispute} />
      {localError ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {localError}
        </Text>
      ) : null}
      {canRespond && statement.lines.length > 0 ? (
        <Button disabled={busy} onPress={() => onRespond(draft)}>
          Gửi phản hồi
        </Button>
      ) : null}
    </Card>
  )
}

/** Tenant-facing move-out cards: handover, deduction statement, refund receipt. */
export function MoveOutCards({
  state,
}: {
  state: MoveOutState
}): React.ReactElement | null {
  const [localError, setLocalError] = useState<string | null>(null)
  const { stage, handover, statement, actions, busy } = state
  const view = getMoveOutStageView(stage)

  if (state.isLoading) {
    return <ActivityIndicator accessibilityLabel="Đang tải thông tin trả nhà" />
  }

  const handleRespond = (draft: ResponseDraft): void => {
    if (!statement) return
    const result = buildLineResponses(
      statement.lines.filter(l => !l.tenantResponse),
      draft
    )
    if (!result.ok) {
      setLocalError(result.error)
      return
    }
    setLocalError(null)
    void actions.respond(result.responses)
  }

  const pendingRefunds =
    statement?.refunds.filter(r => !r.tenantAcknowledgedAt) ?? []

  return (
    <View className="gap-3">
      <Card className="gap-2">
        <View className="flex-row items-center gap-2">
          <Ionicons
            name={
              view.journeyStatus === 'completed'
                ? 'checkmark-circle-outline'
                : 'home-outline'
            }
            size={18}
            color={themeColors.primary}
          />
          <Text className="flex-1 text-sm font-bold text-fg">{view.label}</Text>
        </View>
        <Text className="text-xs leading-5 text-muted">{view.description}</Text>
        {state.error ? (
          <Text accessibilityRole="alert" className="text-xs text-danger">
            {state.error}
          </Text>
        ) : null}
      </Card>

      {handover ? <HandoverDetails handover={handover} /> : null}
      {handover?.status === 'completed' ? (
        <HandoverPdfButton contractId={handover.contractId} />
      ) : null}

      {stage === 'confirm-handover' ? (
        <View className="gap-2">
          <Button
            disabled={busy}
            onPress={() => void actions.confirmHandover()}
          >
            Xác nhận biên bản trả nhà
          </Button>
          <NoteAction
            label="Phản đối biên bản"
            placeholder="Nêu điểm chưa đúng trong biên bản"
            busy={busy}
            variant="secondary"
            onSubmit={note => actions.objectHandover(note)}
          />
          {handover?.discrepancies.some(
            item => item.revision === handover.revision
          ) ? (
            <Text className="text-xs text-warning">
              Đã gửi phản đối. Chờ chủ nhà sửa biên bản để bạn xác nhận lại.
            </Text>
          ) : null}
          {state.error ? (
            <Text accessibilityRole="alert" className="text-xs text-danger">
              {state.error}
            </Text>
          ) : null}
        </View>
      ) : null}
      {stage === 'handover-expired' ? (
        <NoteAction
          label="Yêu cầu tranh chấp"
          placeholder="Nêu lý do bạn không đồng ý"
          busy={busy}
          variant="danger"
          onSubmit={note => actions.disputeHandover(note)}
        />
      ) : null}

      {statement && statement.status !== 'draft' ? (
        <StatementCard
          statement={statement}
          canRespond={stage === 'respond-deductions'}
          busy={busy}
          onRespond={handleRespond}
          localError={localError}
        />
      ) : null}
      {statement && isStatementDisputable(statement) ? (
        <NoteAction
          label="Yêu cầu tranh chấp"
          placeholder="Nêu lý do bạn không đồng ý"
          busy={busy}
          variant="danger"
          onSubmit={note => actions.disputeStatement(note)}
        />
      ) : null}

      {statement && stage === 'awaiting-refund' ? (
        <Card className="gap-2">
          <TenantRefundWallet />
        </Card>
      ) : null}

      {statement && stage === 'confirm-refund'
        ? pendingRefunds.map(refund => (
            <Card key={refund.id} className="gap-2">
              <Text className="text-sm font-bold text-fg">
                Chủ nhà đã hoàn {formatCurrency(refund.amount)}
              </Text>
              <Text className="text-xs text-muted">
                Ngày hoàn: {formatDate(refund.paidAt)} - Mã giao dịch:{' '}
                {refund.transactionRef}
              </Text>
              <Text className="text-xs text-muted">
                Ứng dụng không giữ, không chuyển và không kiểm chứng tiền.
              </Text>
              <Button
                disabled={busy}
                onPress={() => void actions.acknowledgeRefund(refund.id)}
              >
                Tôi đã nhận được tiền
              </Button>
            </Card>
          ))
        : null}
    </View>
  )
}
