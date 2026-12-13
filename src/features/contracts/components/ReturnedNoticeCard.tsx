import { useState } from 'react'
import { Text } from 'react-native'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { DatePickerField } from '@/shared/ui/date-picker-field'
import { Notice } from '@/shared/ui/notice'
import { TextField } from '@/shared/ui/text-field'
import {
  canReportReturned,
  getReturnNoticeBanner,
  getReturnNoticeState,
  type ReturnNoticeInput,
} from './move-out-state'

export interface ReturnedNoticeCardProps extends ReturnNoticeInput {
  role: 'tenant' | 'landlord'
  busy: boolean
  error: string | null
  /** Gửi báo đã trả nhà; trả `true` khi thành công. */
  onReport: (returnedAt: string, note: string) => Promise<boolean>
  /** Tải lại hợp đồng sau khi báo thành công. */
  onReported: () => void
}

/** Banner hạn trả nhà, hạn ghi biên bản, và form "Tôi đã trả nhà" cho khách. */
export function ReturnedNoticeCard({
  role,
  busy,
  error,
  onReport,
  onReported,
  ...input
}: ReturnedNoticeCardProps): React.ReactElement | null {
  const [returnedAt, setReturnedAt] = useState('')
  const [note, setNote] = useState('')
  const state = getReturnNoticeState(input)
  const canReport = role === 'tenant' && canReportReturned(input)
  if (!state && !canReport) return null

  const banner = state
    ? getReturnNoticeBanner(state, role, {
        effectiveAt: input.terminationEffectiveAt,
        recordDueAt: input.returnNotice?.recordDueAt,
      })
    : null

  const submit = async (): Promise<void> => {
    if (!returnedAt) return
    if (await onReport(returnedAt, note)) onReported()
  }

  return (
    <Card className="gap-3">
      {banner ? (
        <Notice
          title={banner.title}
          message={banner.message}
          variant={state === 'awaiting-record' ? 'info' : 'warning'}
        />
      ) : null}
      {canReport ? (
        <>
          <Text className="text-xs leading-5 text-muted">
            Nếu bạn đã trả nhà mà chủ nhà chưa ghi biên bản, hãy báo ở đây. Chủ
            nhà sẽ được nhắc ghi biên bản trả nhà.
          </Text>
          <DatePickerField
            label="Ngày trả nhà"
            value={returnedAt}
            onChange={setReturnedAt}
          />
          <TextField
            label="Ghi chú (không bắt buộc)"
            value={note}
            maxLength={1000}
            multiline
            onChangeText={setNote}
          />
          {error ? (
            <Text accessibilityRole="alert" className="text-xs text-danger">
              {error}
            </Text>
          ) : null}
          <Button
            onPress={() => void submit()}
            disabled={busy || !returnedAt}
            loading={busy}
          >
            Tôi đã trả nhà
          </Button>
        </>
      ) : null}
    </Card>
  )
}
