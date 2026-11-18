import { useState } from 'react'
import { Text, View } from 'react-native'
import { describeSaveResult, saveFileToDevice } from '@/shared/lib/save-file'
import { Button } from '@/shared/ui/button'

interface PdfShareButtonProps {
  label: string
  dialogTitle: string
  fallbackError: string
  download: () => Promise<{ uri: string; filename: string }>
}

/** Nút tải một PDF rồi mở hộp thoại lưu hoặc chia sẻ; hiện kết quả ngay dưới nút. */
export function PdfShareButton({
  label,
  dialogTitle,
  fallbackError,
  download,
}: PdfShareButtonProps): React.ReactElement {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const run = async (): Promise<void> => {
    setBusy(true)
    setMessage(null)
    try {
      const file = await download()
      const result = await saveFileToDevice(
        file.uri,
        file.filename,
        'application/pdf',
        dialogTitle
      )
      setMessage(describeSaveResult(result, file.filename))
    } catch (cause: unknown) {
      setMessage(
        cause instanceof Error && cause.message ? cause.message : fallbackError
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
        onPress={() => void run()}
      >
        {label}
      </Button>
      {message ? <Text className="text-xs text-muted">{message}</Text> : null}
    </View>
  )
}
