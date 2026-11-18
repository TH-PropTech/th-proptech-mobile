import { Text, View } from 'react-native'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import { formatCurrency } from '@/shared/lib/format'
import type { DepositStatement, RefundInput } from '../api/move-out-api'
import {
  getStatementStatusLabel,
  isStatementDisputable,
} from './move-out-state'
import { NoteAction } from './NoteAction'
import { RefundRecordForm } from './RefundRecordForm'
import { LandlordRefundViaMocbank } from './RefundViaMocbank'
import {
  canRecordRefund,
  refundPayable,
  refundRemaining,
} from './deduction-statement-state'

const formatDate = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleDateString('vi-VN') : 'Chưa cập nhật'

const CLOSE_REASON_TEXT: Record<string, string> = {
  'tenant-acknowledged': 'Khách thuê đã xác nhận nhận đủ tiền hoàn cọc.',
  'tenant-no-acknowledge':
    'Khách thuê không xác nhận trong hạn nên bảng được đóng tự động.',
  'no-refund-due': 'Không có khoản nào phải hoàn.',
}

interface LandlordStatementViewProps {
  statement: DepositStatement
  busy: boolean
  onDispute: (note: string) => void
  onRecordRefund: (input: RefundInput) => void
}

/** Chủ nhà xem bảng khấu trừ đã gửi, phản hồi của khách, tiền hoàn cọc và ghi nhận hoàn cọc. */
export function LandlordStatementView({
  statement,
  busy,
  onDispute,
  onRecordRefund,
}: LandlordStatementViewProps): React.ReactElement {
  const payable = refundPayable(statement)
  const remaining = refundRemaining(statement)
  const closeText = statement.closeReason
    ? CLOSE_REASON_TEXT[statement.closeReason]
    : undefined

  return (
    <Card className="gap-3">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-sm font-bold text-fg">Bảng khấu trừ cọc</Text>
        <Badge variant="muted">
          {getStatementStatusLabel(statement.status)}
        </Badge>
      </View>
      <Text className="text-xs text-muted">
        Tiền cọc: {formatCurrency(statement.depositAmount)} · Phải hoàn:{' '}
        {formatCurrency(payable)}
        {statement.responseDueAt
          ? ` · Hạn khách phản hồi: ${formatDate(statement.responseDueAt)}`
          : ''}
        {statement.refundDueAt
          ? ` · Hạn hoàn cọc: ${formatDate(statement.refundDueAt)}`
          : ''}
      </Text>
      {statement.lines.length === 0 ? (
        <Text className="text-xs text-muted">Không có khoản khấu trừ nào.</Text>
      ) : null}
      {statement.lines.map(line => {
        const response = line.tenantResponse
        return (
          <View
            key={line.id}
            className="gap-1 rounded-xl border border-border p-3"
          >
            <View className="flex-row justify-between gap-3">
              <Text className="flex-1 text-xs font-semibold text-fg">
                {line.reason}
              </Text>
              <Text className="text-xs font-bold text-danger">
                -{formatCurrency(line.amount)}
              </Text>
            </View>
            {response ? (
              <Text className="text-xs text-muted">
                Khách thuê đã{' '}
                {response.decision === 'accept' ? 'chấp nhận' : 'phản đối'}
                {response.note ? `: ${response.note}` : ''}
              </Text>
            ) : (
              <Text className="text-xs text-muted">
                Khách thuê chưa phản hồi.
              </Text>
            )}
          </View>
        )
      })}
      {statement.accruedRefundInterest ? (
        <Text className="text-xs text-warning">
          Lãi chậm hoàn tạm tính:{' '}
          {formatCurrency(statement.accruedRefundInterest)}. Hệ thống chỉ tính
          và thông báo, hai bên tự thanh toán cho nhau.
        </Text>
      ) : null}
      {statement.refunds.map(refund => (
        <View
          key={refund.id}
          className="gap-1 rounded-xl border border-border p-3"
        >
          <Text className="text-xs font-semibold text-fg">
            Đã hoàn {formatCurrency(refund.amount)} · mã {refund.transactionRef}
          </Text>
          <Text className="text-xs text-muted">
            Ngày hoàn {formatDate(refund.paidAt)} ·{' '}
            {refund.tenantAcknowledgedAt
              ? 'Khách thuê đã xác nhận nhận'
              : 'Chờ khách thuê xác nhận đã nhận'}
          </Text>
          {refund.lateInterest ? (
            <Text className="text-xs text-warning">
              Hoàn trễ {refund.lateInterest.daysLate} ngày: lãi chậm hoàn{' '}
              {formatCurrency(refund.lateInterest.amount)} (
              {refund.lateInterest.ratePerYear}%/năm,{' '}
              {refund.lateInterest.legalBasis}).
            </Text>
          ) : null}
        </View>
      ))}
      {closeText ? (
        <Text className="text-xs text-success">{closeText}</Text>
      ) : null}
      {statement.dispute ? (
        <Text className="text-xs text-danger">
          Tranh chấp: {statement.dispute.note}
        </Text>
      ) : null}
      {canRecordRefund(statement) ? (
        <LandlordRefundViaMocbank
          contractId={statement.contractId}
          remaining={remaining}
        />
      ) : null}
      {canRecordRefund(statement) ? (
        <RefundRecordForm
          remaining={remaining}
          busy={busy}
          onSubmit={onRecordRefund}
        />
      ) : null}
      {isStatementDisputable(statement) ? (
        <NoteAction
          openLabel="Yêu cầu tranh chấp bảng khấu trừ"
          fieldLabel="Lý do tranh chấp"
          submitLabel="Gửi yêu cầu tranh chấp"
          busy={busy}
          onSubmit={onDispute}
        />
      ) : null}
    </Card>
  )
}
