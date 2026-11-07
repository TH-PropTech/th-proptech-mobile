import { useState } from 'react'
import { Text, View } from 'react-native'
import { useImagePicker } from '@/hooks/use-image-picker'
import { useUploadImages } from '@/hooks/use-upload-images'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import {
  buildHandoverInput,
  validateHandoverForm,
  type HandoverFormErrors,
  type HandoverFormInput,
  type MeterPhotoUrls,
} from './handover-form-state'
import { MeterPhotoPicker } from './MeterPhotoPicker'

export type { HandoverFormInput } from './handover-form-state'

interface HandoverFormProps {
  busy: boolean
  submitLabel?: string
  onSubmit: (input: HandoverFormInput) => Promise<void>
}

export function HandoverForm({
  busy,
  submitLabel = 'Ghi biên bản bàn giao',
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

  const uploadMeterPhotos = async (): Promise<MeterPhotoUrls | null> => {
    try {
      return {
        electricity: await uploadImages(electricPhotos.images),
        water: await uploadImages(waterPhotos.images),
      }
    } catch {
      setUploadError('Không thể tải ảnh công tơ. Vui lòng thử lại.')
      return null
    }
  }

  const submit = async (): Promise<void> => {
    const found = validateHandoverForm({
      electricity,
      water,
      keyCount,
      electricityPhotoCount: electricPhotos.images.length,
      waterPhotoCount: waterPhotos.images.length,
    })
    setErrors(found)
    setUploadError(null)
    if (Object.keys(found).length > 0) return
    const meterPhotos = await uploadMeterPhotos()
    if (!meterPhotos) return
    await onSubmit(
      buildHandoverInput({ electricity, water, keyCount, notes }, meterPhotos)
    )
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
        label="Ảnh công tơ điện"
        images={electricPhotos.images}
        error={errors.electricityPhotos}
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
        label="Ảnh công tơ nước"
        images={waterPhotos.images}
        error={errors.waterPhotos}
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
        {submitLabel}
      </Button>
    </View>
  )
}
