import { useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { themeColors } from '@/shared/config/theme'
import { HandoverForm } from '@/features/payments/components/HandoverForm'
import type { HandoverFormInput } from '@/features/payments/components/handover-form-state'
import {
  disputeDepositStatement,
  disputeMoveOutHandover,
  getUtilitySuggestions,
  isMeterRegressionError,
  recordDepositRefund,
  recordMoveOutHandover,
  reviseMoveOutHandover,
  saveDepositStatementDraft,
  submitDepositStatement,
  type DeductionLineInput,
  type RecordMoveOutInput,
  type RefundInput,
} from '../api/move-out-api'
import { DeductionStatementEditor } from './DeductionStatementEditor'
import { LandlordStatementView } from './LandlordStatementView'
import { HandoverPdfButton } from './HandoverPdfButton'
import { MoveOutExtraFields } from './MoveOutExtraFields'
import {
  initialExtraDraft,
  moveOutExtraProblem,
  type MoveOutExtraProblem,
  toRecordExtra,
  type MoveOutExtraDraft,
} from './move-out-record-state'
import { HandoverDetails } from './MoveOutCards'
import { NoteAction } from './NoteAction'
import type { MoveOutState } from './use-move-out'

export const METER_REGRESSION_MESSAGE =
  'Chỉ số trả nhà nhỏ hơn chỉ số nhận nhà. Vui lòng kiểm tra lại hoặc xác nhận công tơ đã được thay.'
const RECORD_FALLBACK = 'Không thể ghi biên bản trả nhà.'
const RAW_CODE = /^[A-Z][A-Z0-9_]+$/

/** Lỗi nghiệp vụ dạng mã thô (ví dụ `MOVE_OUT_HANDOVER_EXISTS`) không hiện cho người dùng. */
const readableError = (cause: unknown, fallback = RECORD_FALLBACK): string =>
  cause instanceof Error && cause.message && !RAW_CODE.test(cause.message)
    ? cause.message
    : fallback

type HandoverMode = 'record' | 'revise'

const EXTRA_PROBLEM_MESSAGE: Record<
  NonNullable<MoveOutExtraProblem>,
  string
> = {
  'invalid-date':
    'Ngày trả nhà không hợp lệ (dạng năm-tháng-ngày, không sau hôm nay).',
  'before-move-in': 'Ngày trả nhà không được trước ngày nhận nhà.',
  'incomplete-item': 'Mỗi thiết bị cần có tên và số lượng từ 1 trở lên.',
}

interface LandlordMoveOutCardProps {
  contractId: string
  state: MoveOutState
  canRecord: boolean
  /** Tiền cọc của hợp đồng; dùng khi bảng khấu trừ chưa được tạo nên chưa có số cọc riêng. */
  depositAmount: number
  /** Hợp đồng chấm dứt trước khi nhận nhà: không có biên bản trả nhà. */
  skipsHandover?: boolean
  /** Thời điểm nhận nhà; ngày trả nhà không được trước ngày này. */
  moveInHandedOverAt?: string | null
}

/**
 * Phía chủ nhà của việc trả nhà, giống web: ghi và sửa biên bản, tải PDF, tranh chấp,
 * soạn và gửi bảng khấu trừ cọc, ghi nhận hoàn cọc.
 */
export function LandlordMoveOutCard({
  contractId,
  state,
  canRecord,
  depositAmount,
  skipsHandover = false,
  moveInHandedOverAt = null,
}: LandlordMoveOutCardProps): React.ReactElement | null {
  const [formOpen, setFormOpen] = useState(false)
  const [extra, setExtra] = useState<MoveOutExtraDraft>(() =>
    initialExtraDraft(null)
  )
  const [extraError, setExtraError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pendingRegression, setPendingRegression] = useState<{
    input: RecordMoveOutInput
    mode: HandoverMode
  } | null>(null)

  const run = async (
    task: () => Promise<unknown>,
    fallback: string
  ): Promise<boolean> => {
    setBusy(true)
    setError(null)
    try {
      await task()
      await state.reload()
      return true
    } catch (cause: unknown) {
      setError(readableError(cause, fallback))
      return false
    } finally {
      setBusy(false)
    }
  }

  const sendHandover = async (
    input: RecordMoveOutInput,
    mode: HandoverMode
  ): Promise<void> => {
    setBusy(true)
    setError(null)
    setPendingRegression(null)
    try {
      if (mode === 'record') await recordMoveOutHandover(contractId, input)
      else await reviseMoveOutHandover(contractId, input)
      setFormOpen(false)
      await state.reload()
    } catch (cause: unknown) {
      if (isMeterRegressionError(cause)) {
        setPendingRegression({ input, mode })
        return
      }
      setError(readableError(cause))
    } finally {
      setBusy(false)
    }
  }

  const openForm = (mode: HandoverMode): void => {
    setExtra(initialExtraDraft(mode === 'revise' ? state.handover : null))
    setExtraError(null)
    setFormOpen(true)
  }

  const handleSubmit = async (
    mode: HandoverMode,
    input: HandoverFormInput
  ): Promise<void> => {
    const now = new Date()
    const problem = moveOutExtraProblem(extra, now, moveInHandedOverAt)
    if (problem) {
      setExtraError(EXTRA_PROBLEM_MESSAGE[problem])
      return
    }
    setExtraError(null)
    await sendHandover({ ...input, ...toRecordExtra(extra, now) }, mode)
  }

  const handleAcknowledge = (): void => {
    if (!pendingRegression) return
    void sendHandover(
      { ...pendingRegression.input, acknowledgeMeterRegression: true },
      pendingRegression.mode
    )
  }

  const saveDraft = (lines: DeductionLineInput[]): void => {
    void run(
      () => saveDepositStatementDraft(contractId, lines),
      'Không lưu được bảng khấu trừ.'
    )
  }

  const submitStatement = (lines: DeductionLineInput[]): void => {
    void run(async () => {
      await saveDepositStatementDraft(contractId, lines)
      await submitDepositStatement(contractId)
    }, 'Không gửi được bảng khấu trừ cho khách.')
  }

  const recordRefund = (input: RefundInput): void => {
    void run(
      () => recordDepositRefund(contractId, input),
      'Không ghi nhận được khoản hoàn cọc.'
    )
  }

  const disputeStatement = (note: string): void => {
    void run(
      () => disputeDepositStatement(contractId, note),
      'Không gửi được yêu cầu tranh chấp.'
    )
  }

  const regressionPrompt = pendingRegression ? (
    <View className="gap-2">
      <Text accessibilityRole="alert" className="text-xs text-warning">
        {METER_REGRESSION_MESSAGE}
      </Text>
      <Button disabled={busy} loading={busy} onPress={handleAcknowledge}>
        Công tơ đã được thay, vẫn ghi biên bản
      </Button>
    </View>
  ) : null

  const errors = (
    <>
      {state.error ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {state.error}
        </Text>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {error}
        </Text>
      ) : null}
    </>
  )

  if (state.isLoading) {
    return <ActivityIndicator accessibilityLabel="Đang tải thông tin trả nhà" />
  }

  const { handover, statement } = state
  const skipped = skipsHandover && !handover

  if (!handover && !skipped) {
    if (!canRecord) return null
    return (
      <Card className="gap-3">
        <View className="flex-row items-center gap-2">
          <Ionicons name="home-outline" size={18} color={themeColors.primary} />
          <Text className="flex-1 text-sm font-bold text-fg">
            Biên bản trả nhà
          </Text>
        </View>
        <Text className="text-xs leading-5 text-muted">
          Ghi chỉ số điện, nước và chụp ảnh công tơ khi nhận lại nhà. Khách thuê
          sẽ xem và xác nhận biên bản.
        </Text>
        {errors}
        {regressionPrompt}
        {formOpen ? (
          <>
            <MoveOutExtraFields
              draft={extra}
              error={extraError}
              disabled={busy}
              onChange={setExtra}
            />
            <HandoverForm
              busy={busy}
              submitLabel="Ghi biên bản trả nhà"
              onSubmit={input => handleSubmit('record', input)}
            />
          </>
        ) : (
          <Button onPress={() => openForm('record')}>
            Ghi biên bản trả nhà
          </Button>
        )}
      </Card>
    )
  }

  const handoverOpen = handover?.status === 'recorded'
  const canEditStatement =
    (handover?.status === 'completed' || skipped) &&
    (!statement || statement.status === 'draft')

  return (
    <View className="gap-3">
      {handover ? <HandoverDetails handover={handover} /> : null}
      {skipped ? (
        <Card>
          <Text
            testID="move-out-handover-skipped"
            className="text-xs leading-5 text-muted"
          >
            Hợp đồng chấm dứt trước khi khách nhận nhà nên không có biên bản trả
            nhà. Tiền cọc được quyết toán ngay theo thỏa thuận chấm dứt và khoản
            2 Điều 328 Bộ luật Dân sự 2015.
          </Text>
        </Card>
      ) : null}
      {errors}
      {handoverOpen ? (
        <Card className="gap-2">
          <Text className="text-xs leading-5 text-muted">
            Khách thuê chưa xác nhận. Nếu khách báo sai lệch, bạn sửa biên bản
            (tạo bản mới) để khách xác nhận lại.
          </Text>
          {regressionPrompt}
          {formOpen ? (
            <>
              <MoveOutExtraFields
                draft={extra}
                error={extraError}
                disabled={busy}
                onChange={setExtra}
              />
              <HandoverForm
                busy={busy}
                submitLabel="Lưu bản sửa"
                onSubmit={input => handleSubmit('revise', input)}
              />
            </>
          ) : (
            <Button variant="secondary" onPress={() => openForm('revise')}>
              Sửa biên bản (tạo bản mới, khách xác nhận lại)
            </Button>
          )}
          <NoteAction
            openLabel="Yêu cầu tranh chấp biên bản"
            fieldLabel="Lý do tranh chấp"
            submitLabel="Gửi yêu cầu tranh chấp"
            busy={busy}
            onSubmit={note =>
              void run(
                () => disputeMoveOutHandover(contractId, note),
                'Không gửi được yêu cầu tranh chấp.'
              )
            }
          />
        </Card>
      ) : null}
      {handover?.status === 'completed' ? (
        <HandoverPdfButton contractId={contractId} />
      ) : null}
      {canEditStatement ? (
        <Card className="gap-3">
          <Text className="text-sm font-bold text-fg">Bảng khấu trừ cọc</Text>
          <DeductionStatementEditor
            key={statement?._id ?? 'new-statement'}
            depositAmount={statement?.depositAmount ?? depositAmount}
            initialLines={(statement?.lines ?? []).map(line => ({
              reason: line.reason,
              amount: line.amount,
              evidenceUrls: line.evidenceUrls,
            }))}
            busy={busy}
            onSave={saveDraft}
            onSubmit={submitStatement}
            loadSuggestions={months =>
              getUtilitySuggestions(contractId, months)
            }
          />
        </Card>
      ) : null}
      {statement && statement.status !== 'draft' ? (
        <LandlordStatementView
          statement={statement}
          busy={busy}
          onDispute={disputeStatement}
          onRecordRefund={recordRefund}
        />
      ) : null}
    </View>
  )
}
