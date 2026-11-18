import { useState } from 'react'
import { View } from 'react-native'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'

interface NoteActionProps {
  openLabel: string
  fieldLabel: string
  submitLabel: string
  busy: boolean
  onSubmit: (note: string) => void
}

/** Nút mở ô nhập lý do rồi gửi; dùng cho tranh chấp và các thao tác cần ghi chú. */
export function NoteAction({
  openLabel,
  fieldLabel,
  submitLabel,
  busy,
  onSubmit,
}: NoteActionProps): React.ReactElement {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')

  if (!open) {
    return (
      <Button variant="secondary" disabled={busy} onPress={() => setOpen(true)}>
        {openLabel}
      </Button>
    )
  }
  return (
    <View className="gap-2">
      <TextField
        label={fieldLabel}
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={500}
      />
      <Button
        disabled={busy || !note.trim()}
        loading={busy}
        onPress={() => onSubmit(note.trim())}
      >
        {submitLabel}
      </Button>
    </View>
  )
}
