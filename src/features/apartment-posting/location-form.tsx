import React from 'react'
import { ScrollView, Text, View } from 'react-native'
import { TextField } from '@/shared/ui/text-field'
import { Button } from '@/shared/ui/button'

interface LocationFormProps {
  formData: {
    city: string
    district: string
    ward: string
    street: string
    projectName: string
  }
  updateFormData: (data: Partial<LocationFormProps['formData']>) => void
  onNext: () => void
}

export function LocationForm({
  formData,
  updateFormData,
  onNext,
}: LocationFormProps): React.ReactElement {
  const isFormValid =
    formData.city.trim().length > 0 &&
    formData.district.trim().length > 0 &&
    formData.ward.trim().length > 0 &&
    formData.street.trim().length > 0

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 40 }}
      className="flex-1 bg-transparent p-4"
    >
      <Text className="font-display font-bold text-lg text-fg mb-1">
        Vị trí căn hộ
      </Text>
      <Text className="font-body text-xs text-muted mb-6">
        Cung cấp thông tin địa chỉ chính xác của căn hộ để tăng độ tin cậy.
      </Text>

      <View className="gap-4">
        {/* City/Province */}
        <TextField
          label="Tỉnh / Thành phố *"
          placeholder="Ví dụ: TP. Hồ Chí Minh, Hà Nội"
          value={formData.city}
          onChangeText={text => updateFormData({ city: text })}
        />

        {/* District */}
        <TextField
          label="Quận / Huyện *"
          placeholder="Ví dụ: Bình Thạnh, Cầu Giấy"
          value={formData.district}
          onChangeText={text => updateFormData({ district: text })}
        />

        {/* Ward */}
        <TextField
          label="Phường / Xã *"
          placeholder="Ví dụ: Phường 22, Dịch Vọng"
          value={formData.ward}
          onChangeText={text => updateFormData({ ward: text })}
        />

        {/* Street & House Number */}
        <TextField
          label="Số nhà, Tên đường *"
          placeholder="Ví dụ: 208 Nguyễn Hữu Cảnh"
          value={formData.street}
          onChangeText={text => updateFormData({ street: text })}
        />

        <TextField
          label="Thuộc dự án (Không bắt buộc)"
          placeholder="Ví dụ: Vinhomes Central Park"
          value={formData.projectName}
          onChangeText={text => updateFormData({ projectName: text })}
        />
      </View>

      <Button
        onPress={onNext}
        disabled={!isFormValid}
        className="mt-8"
        size="lg"
      >
        Tiếp tục
      </Button>
    </ScrollView>
  )
}
