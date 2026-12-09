import { useState } from 'react'
import { Text, View } from 'react-native'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { HelpTip } from '@/shared/ui/help-tip'
import { TextField } from '@/shared/ui/text-field'
import { CONTRACT_HELP } from '../lib/contract-help'
import { ChangeRequestSheet } from './ChangeRequestSheet'
import type { ContractChangeRequest } from '../api/change-requests-api'
import {
  formatChangeValue,
  getChangeFieldLabel,
  getChangeRequestActions,
  getChangeRequestStatusLabel,
} from './change-request-state'
import type { ChangeRequestsState } from './use-change-requests'

interface ChangeRequestCardsProps {
  state: ChangeRequestsState
  userId: string
  /** Người xem là một bên của hợp đồng nên được gửi yêu cầu (khi hợp đồng chưa khóa). */
  isParty: boolean
}

function ReasonAction({
  label,
  busy,
  onSubmit,
}: {
  label: string
  busy: boolean
  onSubmit: (reason: string) => void
}): React.ReactElement {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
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
        placeholder="Nhập lý do"
        value={reason}
        onChangeText={setReason}
        multiline
      />
      <Button
        variant="secondary"
        disabled={busy || !reason.trim()}
        onPress={() => onSubmit(reason.trim())}
      >
        {label}
      </Button>
    </View>
  )
}

function RequestCard({
  request,
  state,
  userId,
}: {
  request: ContractChangeRequest
  state: ChangeRequestsState
  userId: string
}): React.ReactElement {
  const actions = getChangeRequestActions(request, userId)
  return (
    <Card className="gap-2">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Text className="text-sm font-bold text-fg">
          {request.requestedRole === 'landlord' ? 'Chủ nhà' : 'Khách thuê'} đề
          nghị chỉnh sửa
        </Text>
        <Badge variant="muted">
          {getChangeRequestStatusLabel(request.status, request.requestedRole)}
        </Badge>
      </View>
      {request.changes.map(change => (
        <Text key={change.field} className="text-xs text-fg">
          {getChangeFieldLabel(change.field)}:{' '}
          {formatChangeValue(change.field, change.before)} →{' '}
          {formatChangeValue(change.field, change.after)}
        </Text>
      ))}
      <Text className="text-xs text-muted">Lý do: {request.reason}</Text>
      {request.decisionReason ? (
        <Text className="text-xs text-muted">
          Phản hồi: {request.decisionReason}
        </Text>
      ) : null}
      {actions.canAccept ? (
        <Button
          disabled={state.busy}
          onPress={() => void state.accept(request._id)}
        >
          Đồng ý chỉnh sửa
        </Button>
      ) : null}
      {actions.canReject ? (
        <ReasonAction
          label="Từ chối"
          busy={state.busy}
          onSubmit={reason => void state.reject(request._id, reason)}
        />
      ) : null}
      {actions.canWithdraw ? (
        <ReasonAction
          label="Rút yêu cầu"
          busy={state.busy}
          onSubmit={reason => void state.withdraw(request._id, reason)}
        />
      ) : null}
    </Card>
  )
}

/** Hiển thị yêu cầu chỉnh sửa hợp đồng nháp để chủ nhà hoặc khách phản hồi. */
export function ChangeRequestCards({
  state,
  userId,
  isParty,
}: ChangeRequestCardsProps): React.ReactElement | null {
  const [formOpen, setFormOpen] = useState(false)
  const canCreate = isParty && !state.locked && !state.isLoading
  const hasOpen = state.items.some(
    item => item.status === 'pending-counterparty'
  )
  if (state.items.length === 0 && !state.error && !canCreate) return null
  return (
    <View className="gap-3" testID="change-request-cards">
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-bold uppercase tracking-wider text-muted">
          Yêu cầu chỉnh sửa hợp đồng nháp
        </Text>
        <HelpTip entry={CONTRACT_HELP.changeRequest} />
      </View>
      {canCreate ? (
        <View className="gap-1">
          <Button
            disabled={state.busy || hasOpen}
            onPress={() => setFormOpen(true)}
            accessibilityLabel="Yêu cầu chỉnh sửa hợp đồng"
          >
            Yêu cầu chỉnh sửa
          </Button>
          {hasOpen ? (
            <Text className="text-[11px] text-muted">
              Đang có một yêu cầu chờ phản hồi, chưa gửi thêm được.
            </Text>
          ) : null}
        </View>
      ) : null}
      {state.locked && isParty ? (
        <Text className="text-xs text-muted">
          Hợp đồng đã khóa nội dung nên không sửa được nữa. Muốn thay đổi điều
          khoản: nếu hai bên chưa ký đủ thì hủy hợp đồng này, tạo lại hợp đồng
          mới rồi gửi yêu cầu chỉnh sửa trước khi khóa nội dung; nếu hai bên đã
          ký đủ thì không hủy được nữa mà chấm dứt hợp đồng.
        </Text>
      ) : null}
      <ChangeRequestSheet
        visible={formOpen}
        busy={state.busy}
        error={state.createError}
        onClose={() => setFormOpen(false)}
        onSubmit={state.create}
      />
      {state.error ? (
        <Text className="text-xs text-danger">{state.error}</Text>
      ) : null}
      {state.items.map(request => (
        <RequestCard
          key={request._id}
          request={request}
          state={state}
          userId={userId}
        />
      ))}
    </View>
  )
}
