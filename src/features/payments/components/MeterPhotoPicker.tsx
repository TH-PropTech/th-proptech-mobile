import { Image, Pressable, Text, View } from 'react-native'
import { Button } from '@/shared/ui/button'
import type { SelectedImage } from '@/hooks/use-image-picker'
import { METER_PHOTOS_MAX } from './handover-form-state'

interface MeterPhotoPickerProps {
  label: string
  images: SelectedImage[]
  error?: string | undefined
  onTake: () => void
  onPick: () => void
  onRemove: (index: number) => void
}

/** Chọn hoặc chụp 1–3 ảnh công tơ; ảnh được nén ở bước chọn (quality 0.8). */
export function MeterPhotoPicker({
  label,
  images,
  error,
  onTake,
  onPick,
  onRemove,
}: MeterPhotoPickerProps): React.ReactElement {
  const full = images.length >= METER_PHOTOS_MAX
  return (
    <View className="gap-2">
      <Text className="text-xs font-semibold uppercase tracking-wider text-fg">
        {label} ({images.length}/{METER_PHOTOS_MAX})
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {images.map((image, index) => (
          <Pressable
            key={image.uri}
            accessibilityRole="button"
            accessibilityLabel={`Xóa ảnh ${index + 1} của ${label}`}
            onPress={() => onRemove(index)}
          >
            <Image
              source={{ uri: image.uri }}
              style={{ width: 72, height: 72, borderRadius: 8 }}
            />
          </Pressable>
        ))}
      </View>
      <View className="flex-row gap-2">
        <Button variant="secondary" disabled={full} onPress={onTake}>
          Chụp ảnh
        </Button>
        <Button variant="secondary" disabled={full} onPress={onPick}>
          Chọn ảnh
        </Button>
      </View>
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
    </View>
  )
}
