import React from 'react'
import { Pressable, Text, View } from 'react-native'
import { TextField } from '@/shared/ui/text-field'
import {
  maxOccupantsError,
  RESIDENCE_AREA_NOTE,
  suggestMaxOccupants,
} from './occupancy'

interface Props {
  value: string
  area: string
  bedrooms: string
  onChange: (value: string) => void
}

export function MaxOccupantsField({
  value,
  area,
  bedrooms,
  onChange,
}: Props): React.ReactElement {
  const suggested = suggestMaxOccupants(Number(area), Number(bedrooms))
  return (
    <View className="gap-2" testID="max-occupants-field">
      <TextField
        label="Số người ở tối đa"
        placeholder="Ví dụ: 4"
        keyboardType="numeric"
        maxLength={2}
        value={value}
        onChangeText={text => onChange(text.replace(/\D/g, ''))}
        error={maxOccupantsError(value) ?? undefined}
        hint="Hồ sơ thuê và yêu cầu thêm người ở không vượt quá số này. Để trống thì theo cấu hình luồng thuê của bạn."
      />
      {suggested !== null && value !== String(suggested) ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => onChange(String(suggested))}
          className="min-h-11 self-start justify-center rounded-xl border border-border px-4"
        >
          <Text className="font-semibold text-xs text-fg">
            Dùng gợi ý: {suggested} người
          </Text>
        </Pressable>
      ) : null}
      <Text className="font-body text-[11px] leading-4 text-muted">
        {RESIDENCE_AREA_NOTE}
      </Text>
    </View>
  )
}
