import { Pressable, Text, TextInput, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import type { MobileOccupantDetail } from '../api/rental-application-api'
import {
  VEHICLE_OPTIONS,
  type RentalDetails,
  type RentalDetailsErrors,
} from './rental-application-details'

interface RentalOptionalDetailsProps {
  details: RentalDetails
  errors: RentalDetailsErrors
  onChange: (patch: Partial<RentalDetails>) => void
}

const CURRENT_YEAR = new Date().getFullYear()

function toCount(text: string): number {
  const value = Number.parseInt(text.replace(/\D/g, ''), 10)
  return Number.isFinite(value) ? value : 0
}

function Field({
  label,
  value,
  placeholder,
  keyboardType,
  maxLength,
  onChange,
}: {
  label: string
  value: string
  placeholder?: string
  keyboardType?: 'default' | 'number-pad' | 'phone-pad'
  maxLength?: number
  onChange: (value: string) => void
}): React.ReactElement {
  return (
    <View className="flex-1 gap-1.5">
      <Text className="text-xs font-semibold text-muted">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        placeholder={placeholder}
        placeholderTextColor={themeColors.muted}
        keyboardType={keyboardType ?? 'default'}
        maxLength={maxLength}
        onChangeText={onChange}
        className="min-h-12 rounded-xl border border-border bg-surface-muted px-3 text-sm text-fg"
      />
    </View>
  )
}

function ErrorText({
  text,
}: {
  text?: string | undefined
}): React.ReactElement | null {
  return text ? (
    <Text accessibilityRole="alert" className="text-xs text-danger">
      {text}
    </Text>
  ) : null
}

export function RentalOptionalDetails({
  details,
  errors,
  onChange,
}: RentalOptionalDetailsProps): React.ReactElement {
  const { occupantsDetail, emergencyContact, vehicleCounts } = details

  // Người nộp hồ sơ không nằm trong danh sách này.
  const coOccupantCount = Math.max(0, details.occupants - 1)

  const syncOccupants = (): void =>
    onChange({
      occupantsDetail: Array.from(
        { length: coOccupantCount },
        (_, index): MobileOccupantDetail =>
          occupantsDetail[index] ?? {
            fullName: '',
            birthYear: 0,
            relationship: '',
          }
      ),
    })

  const patchOccupant = (
    index: number,
    patch: Partial<MobileOccupantDetail>
  ): void =>
    onChange({
      occupantsDetail: occupantsDetail.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item
      ),
    })

  const patchContact = (patch: Partial<typeof emergencyContact>): void =>
    onChange({ emergencyContact: { ...emergencyContact, ...patch } })

  return (
    <View className="gap-3 rounded-xl border border-border p-3">
      <Text className="text-xs font-bold uppercase text-muted">
        Thông tin bổ sung (không bắt buộc)
      </Text>

      {coOccupantCount > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={syncOccupants}
          className="min-h-11 items-center justify-center rounded-xl border border-border bg-surface-muted"
        >
          <Text className="text-sm font-semibold text-fg">
            {occupantsDetail.length > 0
              ? 'Cập nhật danh sách người ở cùng'
              : 'Thêm thông tin người ở cùng'}
          </Text>
        </Pressable>
      ) : null}
      {occupantsDetail.map((occupant, index) => (
        <View key={index} className="gap-2">
          <Field
            label={`Họ tên người ở cùng ${index + 1}`}
            value={occupant.fullName}
            onChange={fullName => patchOccupant(index, { fullName })}
          />
          <View className="flex-row gap-2">
            <Field
              label={`Năm sinh người ở cùng ${index + 1}`}
              value={occupant.birthYear ? String(occupant.birthYear) : ''}
              keyboardType="number-pad"
              maxLength={4}
              placeholder={`1900 – ${CURRENT_YEAR}`}
              onChange={text =>
                patchOccupant(index, { birthYear: toCount(text) })
              }
            />
            <Field
              label={`Quan hệ người ở cùng ${index + 1}`}
              value={occupant.relationship}
              onChange={relationship => patchOccupant(index, { relationship })}
            />
          </View>
        </View>
      ))}
      <ErrorText text={errors.occupantsDetail} />

      <Text className="text-xs font-semibold text-muted">Liên hệ khẩn cấp</Text>
      <Field
        label="Tên liên hệ khẩn cấp"
        value={emergencyContact.fullName}
        onChange={fullName => patchContact({ fullName })}
      />
      <View className="flex-row gap-2">
        <Field
          label="Mối quan hệ"
          value={emergencyContact.relationship}
          onChange={relationship => patchContact({ relationship })}
        />
        <Field
          label="Số điện thoại"
          value={emergencyContact.phone}
          keyboardType="phone-pad"
          onChange={phone => patchContact({ phone })}
        />
      </View>
      <ErrorText text={errors.emergencyContact} />

      <View className="flex-row gap-2">
        {VEHICLE_OPTIONS.map(({ type, label }) => (
          <Field
            key={type}
            label={label}
            value={vehicleCounts[type] > 0 ? String(vehicleCounts[type]) : ''}
            placeholder="0"
            keyboardType="number-pad"
            maxLength={2}
            onChange={text =>
              onChange({
                vehicleCounts: { ...vehicleCounts, [type]: toCount(text) },
              })
            }
          />
        ))}
      </View>

      <Field
        label="Mã lịch xem căn hộ"
        value={details.viewingBookingId}
        onChange={viewingBookingId => onChange({ viewingBookingId })}
      />
    </View>
  )
}
