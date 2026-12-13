import { useState } from 'react'
import { Text, View } from 'react-native'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { TextField } from '@/shared/ui/text-field'
import { formatCurrency } from '@/shared/lib/format'
import type { DeductionLineInput, UtilitySuggestion } from '../api/move-out-api'
import {
  DEDUCTION_MAX_LINES,
  DEDUCTION_REASON_MAX,
  UTILITY_SUGGESTION_NOTES,
  applySuggestion,
  deductionProblem,
  deductionTotal,
  parseUnpaidMonths,
  toDrafts,
  toInputs,
  type DeductionLineDraft,
  SUGGESTION_LABELS,
} from './deduction-statement-state'
import { EvidencePhotoField } from './EvidencePhotoField'

interface DeductionStatementEditorProps {
  depositAmount: number
  initialLines: DeductionLineInput[]
  busy: boolean
  onSave: (lines: DeductionLineInput[]) => void
  /** Lưu rồi gửi cho khách. */
  onSubmit: (lines: DeductionLineInput[]) => void
  loadSuggestions: (unpaidServiceMonths: number) => Promise<UtilitySuggestion>
}

const PROBLEM_TEXT = {
  'exceeds-deposit': 'Tổng khấu trừ không được vượt quá tiền cọc.',
  'incomplete-line': 'Mỗi khoản cần có lý do và số tiền từ 1 đồng trở lên.',
} as const

/** Chủ nhà soạn bảng khấu trừ cọc: từng khoản có lý do, số tiền, ảnh chứng từ; có gợi ý điện nước. */
export function DeductionStatementEditor({
  depositAmount,
  initialLines,
  busy,
  onSave,
  onSubmit,
  loadSuggestions,
}: DeductionStatementEditorProps): React.ReactElement {
  const [lines, setLines] = useState<DeductionLineDraft[]>(() =>
    toDrafts(initialLines)
  )
  const [unpaidMonths, setUnpaidMonths] = useState('0')
  const [suggesting, setSuggesting] = useState(false)
  const [notes, setNotes] = useState<string[]>([])
  const [suggestError, setSuggestError] = useState<string | null>(null)

  const total = deductionTotal(lines)
  const problem = deductionProblem(lines, depositAmount)
  const blocked = busy || problem !== null

  const update = (index: number, patch: Partial<DeductionLineDraft>): void =>
    setLines(current =>
      current.map((line, i) => (i === index ? { ...line, ...patch } : line))
    )

  const suggest = async (): Promise<void> => {
    setSuggesting(true)
    setSuggestError(null)
    try {
      const result = await loadSuggestions(parseUnpaidMonths(unpaidMonths))
      setLines(current => applySuggestion(current, result))
      setNotes(result.notes.map(code => UTILITY_SUGGESTION_NOTES[code] ?? code))
    } catch (cause: unknown) {
      setSuggestError(
        cause instanceof Error && cause.message
          ? cause.message
          : 'Không tải được gợi ý. Vui lòng thử lại.'
      )
    } finally {
      setSuggesting(false)
    }
  }

  return (
    <View className="gap-3">
      <Text className="text-xs leading-5 text-muted">
        Tiền cọc: {formatCurrency(depositAmount)}. Mỗi khoản khấu trừ cần có lý
        do; nên kèm ảnh chứng từ. Nếu không khấu trừ khoản nào, hãy chốt bảng
        trống.
      </Text>

      <Card className="gap-2 bg-surface-muted">
        <Text className="text-xs font-bold text-fg">
          Gợi ý khoản điện, nước và dịch vụ
        </Text>
        <Text className="text-xs leading-5 text-muted">
          Hệ thống tính từ chỉ số công tơ ở biên bản nhận nhà và trả nhà, nhân
          với đơn giá trong hợp đồng. Bạn xem và sửa trước khi gửi khách.
        </Text>
        <TextField
          label="Số tháng phí dịch vụ chưa thu"
          keyboardType="number-pad"
          value={unpaidMonths}
          onChangeText={setUnpaidMonths}
        />
        <Button
          variant="secondary"
          loading={suggesting}
          disabled={busy || suggesting}
          onPress={() => void suggest()}
        >
          Gợi ý khoản điện nước từ chỉ số công tơ
        </Button>
        {notes.map(message => (
          <Text key={message} className="text-xs text-muted">
            {message}
          </Text>
        ))}
        {suggestError ? (
          <Text accessibilityRole="alert" className="text-xs text-danger">
            {suggestError}
          </Text>
        ) : null}
      </Card>

      {lines.map((line, index) => (
        <View key={index} className="gap-2 rounded-xl border border-border p-3">
          {line.source ? (
            <Text className="text-[11px] font-semibold text-info">
              {SUGGESTION_LABELS[line.source]}
            </Text>
          ) : null}
          <TextField
            label="Lý do khấu trừ"
            value={line.reason}
            maxLength={DEDUCTION_REASON_MAX}
            onChangeText={reason => update(index, { reason })}
          />
          <TextField
            label="Số tiền (đ)"
            keyboardType="number-pad"
            value={line.amount}
            onChangeText={amount =>
              update(index, { amount: amount.replace(/\D/g, '') })
            }
          />
          <EvidencePhotoField
            urls={line.evidenceUrls}
            disabled={busy}
            onChange={evidenceUrls => update(index, { evidenceUrls })}
          />
          <Button
            variant="ghost"
            disabled={busy}
            accessibilityLabel={`Xóa khoản ${index + 1}`}
            onPress={() =>
              setLines(current => current.filter((_, i) => i !== index))
            }
          >
            Xóa khoản này
          </Button>
        </View>
      ))}

      {lines.length < DEDUCTION_MAX_LINES ? (
        <Button
          variant="secondary"
          disabled={busy}
          onPress={() =>
            setLines(current => [
              ...current,
              { reason: '', amount: '', evidenceUrls: [] },
            ])
          }
        >
          Thêm khoản khấu trừ
        </Button>
      ) : null}

      <Text className="text-sm font-bold text-fg">
        Tổng khấu trừ: {formatCurrency(total)} · Hoàn lại:{' '}
        {formatCurrency(Math.max(0, depositAmount - total))}
      </Text>
      {problem ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {PROBLEM_TEXT[problem]}
        </Text>
      ) : null}
      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button
            variant="secondary"
            disabled={blocked}
            onPress={() => onSave(toInputs(lines))}
          >
            Lưu nháp
          </Button>
        </View>
        <View className="flex-1">
          <Button disabled={blocked} onPress={() => onSubmit(toInputs(lines))}>
            {lines.length === 0 ? 'Chốt bảng trống' : 'Gửi cho khách'}
          </Button>
        </View>
      </View>
    </View>
  )
}
