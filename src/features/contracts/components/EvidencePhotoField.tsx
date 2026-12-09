import { useEffect, useRef, useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import { Button } from '@/shared/ui/button'
import { useImagePicker } from '@/hooks/use-image-picker'
import { useUploadImages } from '@/hooks/use-upload-images'
import { DEDUCTION_MAX_PHOTOS } from './deduction-statement-state'

interface EvidencePhotoFieldProps {
  urls: string[]
  onChange: (urls: string[]) => void
  disabled?: boolean
  captureLabel?: string
}

/** Ảnh chứng từ của một khoản khấu trừ: chụp hoặc chọn, tải lên ngay, tối đa 5 ảnh. */
export function EvidencePhotoField({
  urls,
  onChange,
  disabled = false,
  captureLabel = 'Chụp ảnh chứng từ',
}: EvidencePhotoFieldProps): React.ReactElement {
  const { images, pickImage, takePhoto, clearImages } = useImagePicker()
  const { uploading, uploadImages } = useUploadImages()
  const [error, setError] = useState<string | null>(null)
  const latest = useRef({ urls, onChange })
  latest.current = { urls, onChange }
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return (): void => {
      mounted.current = false
    }
  }, [])
  const full = urls.length >= DEDUCTION_MAX_PHOTOS

  useEffect(() => {
    if (images.length === 0) return
    const room = DEDUCTION_MAX_PHOTOS - latest.current.urls.length
    const batch = images.slice(0, Math.max(0, room))
    clearImages()
    if (batch.length === 0) return
    // Không hủy theo lần chạy effect: xóa danh sách ảnh đã chọn làm effect chạy lại giữa chừng.
    uploadImages(batch)
      .then(added => {
        if (!mounted.current) return
        setError(null)
        latest.current.onChange([...latest.current.urls, ...added])
      })
      .catch(() => {
        if (mounted.current)
          setError('Không tải được ảnh lên. Vui lòng thử lại.')
      })
  }, [clearImages, images, uploadImages])

  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap gap-2">
        {urls.map((url, index) => (
          <Pressable
            key={url}
            accessibilityRole="button"
            accessibilityLabel={`Bỏ ảnh chứng từ ${index + 1}`}
            disabled={disabled}
            onPress={() => onChange(urls.filter(item => item !== url))}
          >
            <Image
              source={{ uri: url }}
              style={{ width: 64, height: 64, borderRadius: 8 }}
            />
          </Pressable>
        ))}
      </View>
      {full ? null : (
        <View className="flex-row gap-2">
          <Button
            variant="secondary"
            disabled={disabled || uploading}
            onPress={() => void takePhoto()}
          >
            {captureLabel}
          </Button>
          <Button
            variant="secondary"
            disabled={disabled || uploading}
            onPress={() => void pickImage()}
          >
            Chọn ảnh
          </Button>
        </View>
      )}
      {uploading ? (
        <Text className="text-xs text-muted">Đang tải ảnh lên...</Text>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {error}
        </Text>
      ) : null}
    </View>
  )
}
