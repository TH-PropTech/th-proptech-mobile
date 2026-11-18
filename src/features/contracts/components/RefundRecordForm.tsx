import { useState } from 'react'
import { Text, View } from 'react-native'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import { formatCurrency } from '@/shared/lib/format'
import type { RefundInput } from '../api/move-out-api'
import {
  REFUND_NOTE_MAX,
  REFUND_REF_MAX,
  refundProblem,
  toDateText,
  toRefundInput,
  type RefundDraft,
  type RefundProblem,
} from './deduction-statement-state'

interface RefundRecordFormProps {
  remaining: number
  busy: boolean
  onSubmit: (input: RefundInput) => void
}

const PROBLEM_TEXT: Record<Exclude<RefundProblem, null>, string> = {
  'invalid-amount': 'Nhập số tiền đã hoàn (số nguyên từ 1 đồng).',
  'exceeds-remaining': 'Số tiền không được lớn hơn phần cọc còn phải hoàn.',
  'missing-ref': 'Nhập mã giao dịch ngân hàng.',
  'invalid-date':
    'Ngày hoàn không hợp lệ (dạng năm-tháng-ngày, không ở tương lai).',
}

/** Chủ nhà khai báo đã hoàn cọc; nền tảng không chuyển tiền và không kiểm chứng giao dịch. */
export function RefundRecordForm({
  remaining,
  busy,
  onSubmit,
}: RefundRecordFormProps): React.ReactElement {
  const [draft, setDraft] = useState<RefundDraft>(() => ({
    amount: String(remaining),
    transactionRef: '',
    paidAt: toDateText(new Date()),
    note: '',
  }))
  const [touched, setTouched] = useState(false)
  const now = new Date()
  const problem = refundProblem(draft, remaining, now)
  const set = (patch: Partial<RefundDraft>): void =>
    setDraft(current => ({ ...current, ...patch }))

  return (
    <View className="gap-3">
      <Text className="text-xs font-bold text-fg">Khai báo đã hoàn cọc</Text>
      <Text className="text-xs leading-5 text-muted">
        Còn phải hoàn: {formatCurrency(remaining)}. Nền tảng không chuyển tiền
        và không kiểm chứng giao dịch, đây là lời khai của bạn để khách xác
        nhận.
      </Text>
      <TextField
        label="Số tiền đã hoàn (đ)"
        keyboardType="number-pad"
        value={draft.amount}
        onChangeText={amount => set({ amount: amount.replace(/\D/g, '') })}
      />
      <TextField
        label="Ngày hoàn (năm-tháng-ngày)"
        value={draft.paidAt}
        onChangeText={paidAt => set({ paidAt })}
        autoCapitalize="none"
      />
      <TextField
        label="Mã giao dịch ngân hàng"
        value={draft.transactionRef}
        maxLength={REFUND_REF_MAX}
        onChangeText={transactionRef => set({ transactionRef })}
      />
      <TextField
        label="Ghi chú"
        value={draft.note}
        maxLength={REFUND_NOTE_MAX}
        multiline
        onChangeText={note => set({ note })}
      />
      {touched && problem ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {PROBLEM_TEXT[problem]}
        </Text>
      ) : null}
      <Button
        disabled={busy}
        loading={busy}
        onPress={() => {
          setTouched(true)
          if (!problem) onSubmit(toRefundInput(draft, now))
        }}
      >
        Tôi đã hoàn cọc
      </Button>
    </View>
  )
}
