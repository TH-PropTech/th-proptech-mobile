import React, { useState } from 'react'
import { ScrollView, Text, View, Pressable, Image } from 'react-native'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import { Ionicons } from '@expo/vector-icons'
import type { SelectedImage } from '@/hooks/use-image-picker'
import { useUploadImages } from '@/hooks/use-upload-images'
import { useApp } from '@/hooks/use-app'

interface MediaFormProps {
  images: SelectedImage[]
  pickImage: () => Promise<void>
  takePhoto: () => Promise<void>
  removeImage: (index: number) => void
  vrUrl: string
  onChangeVrUrl: (url: string) => void
  onNext: (uploadedUrls: string[]) => void
  onBack: () => void
}

export function MediaForm({
  images,
  pickImage,
  takePhoto,
  removeImage,
  vrUrl,
  onChangeVrUrl,
  onNext,
  onBack,
}: MediaFormProps): React.ReactElement {
  const { showToast } = useApp()
  const { uploading, progress, uploadImages } = useUploadImages()
  const [showOptions, setShowOptions] = useState(false)

  const handleUploadAndNext = async (): Promise<void> => {
    if (images.length === 0) {
      showToast('Vui lòng chọn hoặc chụp tối thiểu 1 ảnh căn hộ', 'error')
      return
    }

    try {
      const urls = await uploadImages(images)
      onNext(urls)
    } catch {
      showToast('Có lỗi xảy ra khi tải ảnh lên. Vui lòng thử lại.', 'error')
    }
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 40 }}
      className="flex-1 bg-transparent p-4"
    >
      <Text className="font-display font-bold text-lg text-fg mb-1">
        Hình ảnh & Media
      </Text>
      <Text className="font-body text-xs text-muted mb-6">
        Đăng tải tối thiểu 1 hình ảnh căn hộ của bạn. Thêm link VR tour nếu có.
      </Text>

      {/* Image Grid */}
      <View className="flex-row flex-wrap gap-3 mb-6">
        {images.map((img, index) => (
          <View
            key={index}
            className="w-[30%] aspect-square rounded-2xl overflow-hidden border border-border relative bg-surface-muted"
          >
            <Image
              source={{ uri: img.uri }}
              className="w-full h-full object-cover"
            />
            <Pressable
              onPress={() => removeImage(index)}
              className="absolute top-1 right-1 bg-black/60 w-6 h-6 rounded-full items-center justify-center"
            >
              <Ionicons name="close" size={14} color="white" />
            </Pressable>
          </View>
        ))}

        {/* Add Image Button */}
        <Pressable
          onPress={() => setShowOptions(!showOptions)}
          className="w-[30%] aspect-square rounded-2xl border-2 border-dashed border-border bg-white items-center justify-center active:bg-surface-muted"
        >
          <Ionicons name="camera-outline" size={24} color="#A49389" />
          <Text className="font-semibold text-[10px] text-muted mt-1">
            Thêm ảnh
          </Text>
        </Pressable>
      </View>

      {/* Option Sheet Triggered by Add Image */}
      {showOptions && (
        <View className="bg-white border border-border p-4 rounded-2xl gap-3 mb-6 shadow-sm">
          <Text className="font-semibold text-xs text-fg uppercase tracking-wider mb-1">
            Chọn nguồn ảnh
          </Text>
          <View className="flex-row gap-4">
            <Pressable
              onPress={async () => {
                setShowOptions(false)
                await takePhoto()
              }}
              className="flex-1 border border-border p-3 rounded-xl flex-row items-center justify-center gap-2 active:bg-surface-muted"
            >
              <Ionicons name="camera" size={18} color="#C65A3A" />
              <Text className="font-semibold text-xs text-fg">Chụp hình</Text>
            </Pressable>

            <Pressable
              onPress={async () => {
                setShowOptions(false)
                await pickImage()
              }}
              className="flex-1 border border-border p-3 rounded-xl flex-row items-center justify-center gap-2 active:bg-surface-muted"
            >
              <Ionicons name="images" size={18} color="#C65A3A" />
              <Text className="font-semibold text-xs text-fg">
                Thư viện ảnh
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* VR URL Input */}
      <View className="mb-6">
        <TextField
          label="Đường dẫn Virtual Tour 3D (VR) nếu có"
          placeholder="Ví dụ: https://my.matterport.com/show/?m=..."
          value={vrUrl}
          onChangeText={onChangeVrUrl}
        />
      </View>

      {/* Uploading progress indicator */}
      {uploading && (
        <View className="bg-primary-soft border border-primary/20 p-4 rounded-2xl gap-2 mb-6">
          <View className="flex-row items-center justify-between">
            <Text className="font-semibold text-xs text-primary">
              Đang tải hình ảnh lên...
            </Text>
            <Text className="font-bold text-xs text-primary">{progress}%</Text>
          </View>
          <View className="h-2 w-full bg-border rounded-full overflow-hidden">
            <View
              style={{ width: `${progress}%` }}
              className="h-full bg-primary"
            />
          </View>
        </View>
      )}

      <View className="flex-row gap-4 mt-8">
        <Button
          variant="secondary"
          onPress={onBack}
          disabled={uploading}
          className="flex-1"
        >
          Quay lại
        </Button>
        <Button
          onPress={handleUploadAndNext}
          disabled={images.length === 0 || uploading}
          loading={uploading}
          className="flex-1"
        >
          Tải ảnh & Tiếp tục
        </Button>
      </View>
    </ScrollView>
  )
}
