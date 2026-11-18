import { useState } from 'react'
import { Text, View } from 'react-native'
import { describeSaveResult, saveFileToDevice } from '@/shared/lib/save-file'
import { Button } from '@/shared/ui/button'
import { downloadMoveOutHandoverPdf } from '../api/move-out-pdf-api'

/** Tải và chia sẻ PDF biên bản trả nhà đã hoàn tất; dùng cho cả chủ nhà và khách thuê. */
export function HandoverPdfButton({
  contractId,
}: {
  contractId: string
}): React.ReactElement {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const download = async (): Promise<void> => {
    setBusy(true)
    setMessage(null)
    try {
      const file = await downloadMoveOutHandoverPdf(contractId)
      const result = await saveFileToDevice(
        file.uri,
        file.filename,
        'application/pdf',
        'Lưu hoặc chia sẻ biên bản trả nhà'
      )
      setMessage(describeSaveResult(result, file.filename))
    } catch (cause: unknown) {
      setMessage(
        cause instanceof Error && cause.message
          ? cause.message
          : 'Không tải được bản PDF biên bản trả nhà.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="gap-2">
      <Button
        variant="secondary"
        disabled={busy}
        loading={busy}
        onPress={() => void download()}
      >
        Tải PDF biên bản trả nhà
      </Button>
      {message ? <Text className="text-xs text-muted">{message}</Text> : null}
    </View>
  )
}
