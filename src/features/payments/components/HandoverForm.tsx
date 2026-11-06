import { useState } from 'react'
import { Text, View } from 'react-native'
import { useImagePicker } from '@/hooks/use-image-picker'
import { useUploadImages } from '@/hooks/use-upload-images'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import {
  parseWholeNumber,
  validateHandoverForm,
  type HandoverFormErrors,
} from './handover-form-state'
import { MeterPhotoPicker } from './MeterPhotoPicker'

export interface HandoverFormInput {
  electricity: number
  water: number
  keyCount: number
  notes?: string
  meterPhotos?: { electricity: string[]; water: string[] }
}

interface HandoverFormProps {
  busy: boolean
  onSubmit: (input: HandoverFormInput) => Promise<void>
}

export function HandoverForm({
  busy,
  onSubmit,
}: HandoverFormProps): React.ReactElement {
  const [electricity, setElectricity] = useState('')
  const [water, setWater] = useState('')
  const [keyCount, setKeyCount] = useState('1')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<HandoverFormErrors>({})
  const [uploadError, setUploadError] = useState<string | null>(null)
  const electricPhotos = useImagePicker()
  const waterPhotos = useImagePicker()
  const { uploading, uploadImages } = useUploadImages()

  const submit = async (): Promise<void> => {
    const found = validateHandoverForm({
      electricity,
      water,
      keyCount,
    })
    setErrors(found)
    setUploadError(null)
    if (Object.keys(found).length > 0) return
    try {
      const electricityUrls = await uploadImages(electricPhotos.images)
      const waterUrls = await uploadImages(waterPhotos.images)
      await onSubmit({
        electricity: parseWholeNumber(electricity) ?? 0,
        water: parseWholeNumber(water) ?? 0,
        keyCount: parseWholeNumber(keyCount) ?? 0,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        ...(electricityUrls.length + waterUrls.length > 0
          ? { meterPhotos: { electricity: electricityUrls, water: waterUrls } }
          : {}),
      })
    } catch {
      setUploadError('Không thể tải ảnh công tơ. Vui lòng thử lại.')
    }
  }

  return (
    <View className="gap-3">
      <TextField
        label="Chỉ số điện"
        keyboardType="number-pad"
        value={electricity}
        onChangeText={setElectricity}
        error={errors.electricity}
      />
      <MeterPhotoPicker
        label="Ảnh công tơ điện (không bắt buộc)"
        images={electricPhotos.images}
        onTake={() => void electricPhotos.takePhoto()}
        onPick={() => void electricPhotos.pickImage()}
        onRemove={electricPhotos.removeImage}
      />
      <TextField
        label="Chỉ số nước"
        keyboardType="number-pad"
        value={water}
        onChangeText={setWater}
        error={errors.water}
      />
      <MeterPhotoPicker
        label="Ảnh công tơ nước (không bắt buộc)"
        images={waterPhotos.images}
        onTake={() => void waterPhotos.takePhoto()}
        onPick={() => void waterPhotos.pickImage()}
        onRemove={waterPhotos.removeImage}
      />
      <TextField
        label="Số chìa khóa"
        keyboardType="number-pad"
        value={keyCount}
        onChangeText={setKeyCount}
        error={errors.keyCount}
      />
      <TextField
        label="Ghi chú điện nước"
        placeholder="Ví dụ: công tơ nước ở hành lang tầng 3"
        value={notes}
        onChangeText={setNotes}
        multiline
      />
      {uploadError ? (
        <Text className="text-xs text-danger">{uploadError}</Text>
      ) : null}
      <Button
        disabled={busy || uploading}
        loading={uploading}
        onPress={() => void submit()}
      >
        Ghi biên bản bàn giao
      </Button>
    </View>
  )
}
