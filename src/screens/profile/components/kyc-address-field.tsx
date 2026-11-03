import * as React from 'react'
import { Text, TextInput, View } from 'react-native'
import { splitAddress, splitWard } from '../lib/kyc-address'
import { useVietnamLocations } from '../lib/use-vietnam-locations'
import { KycSelectField } from './kyc-select-field'
import { PickerModal, type PickerOption } from './kyc-picker-modal'

interface KycAddressFieldProps {
  label: string
  /** Whole address as one string, as the KYC form and backend store it. */
  value: string
  onChange: (value: string) => void
  /** Offer a ward/commune picker below the province (current residence only). */
  withWard?: boolean
  error?: string | undefined
}

interface Edits {
  provinceCode: number | null
  wardCode: number | null
  detail: string
}

const INPUT_CLASS =
  'border border-border rounded-xl px-3 py-2 text-xs text-fg bg-slate-50/50 font-semibold'

function joinParts(...parts: (string | undefined)[]): string {
  return parts
    .map(part => part?.trim() ?? '')
    .filter(Boolean)
    .join(', ')
}

/**
 * Province (and optional ward) pickers plus a free-text detail line. Until the user
 * edits, everything is derived from the OCR text; after the first edit the pickers own it.
 */
export function KycAddressField({
  label,
  value,
  onChange,
  withWard = false,
  error,
}: KycAddressFieldProps): React.ReactElement {
  const { provinces, isLoadingProvinces } = useVietnamLocations(null)
  const [edits, setEdits] = React.useState<Edits | null>(null)
  const [open, setOpen] = React.useState<'province' | 'ward' | null>(null)

  const parsed = React.useMemo(
    () => splitAddress(value, provinces),
    [value, provinces]
  )
  const provinceCode = edits
    ? edits.provinceCode
    : (parsed.province?.code ?? null)
  const { wards, isLoadingWards } = useVietnamLocations(provinceCode)

  const parsedWard = React.useMemo(
    () =>
      withWard && parsed.province
        ? splitWard(parsed.rest, wards)
        : { ward: null, rest: parsed.rest },
    [withWard, parsed, wards]
  )
  const wardCode = edits ? edits.wardCode : (parsedWard.ward?.code ?? null)
  const detail = edits ? edits.detail : parsedWard.rest

  const provinceOptions = React.useMemo<PickerOption[]>(
    () => provinces.map(p => ({ value: String(p.code), label: p.name })),
    [provinces]
  )
  const wardOptions = React.useMemo<PickerOption[]>(
    () => wards.map(w => ({ value: String(w.code), label: w.name })),
    [wards]
  )

  const apply = (next: Edits): void => {
    setEdits(next)
    onChange(
      joinParts(
        next.detail,
        wards.find(w => w.code === next.wardCode)?.name,
        provinces.find(p => p.code === next.provinceCode)?.name
      )
    )
  }

  const errorLine = error ? (
    <Text
      accessibilityRole="alert"
      className="text-[11px] font-semibold text-danger"
    >
      {error}
    </Text>
  ) : null

  // Province list unavailable (offline or API down): fall back to one free-text line.
  if (!isLoadingProvinces && provinces.length === 0) {
    return (
      <View className="gap-1">
        <Text className="font-body text-[10px] text-muted">{label}</Text>
        <TextInput
          value={value}
          onChangeText={onChange}
          accessibilityLabel={label}
          className={INPUT_CLASS}
          multiline
        />
        {errorLine}
      </View>
    )
  }

  const provinceName = provinces.find(p => p.code === provinceCode)?.name ?? ''
  const wardName = wards.find(w => w.code === wardCode)?.name ?? ''

  return (
    <View className="gap-1.5">
      <Text className="font-body text-[10px] text-muted">{label}</Text>
      <View className="flex-row gap-2">
        <KycSelectField
          valueLabel={provinceName}
          placeholder={isLoadingProvinces ? 'Đang tải...' : 'Tỉnh/Thành phố'}
          invalid={Boolean(error)}
          onPress={() => setOpen('province')}
        />
        {withWard ? (
          <KycSelectField
            valueLabel={wardName}
            placeholder={
              provinceCode === null
                ? 'Chọn tỉnh trước'
                : isLoadingWards
                  ? 'Đang tải...'
                  : 'Phường/Xã'
            }
            disabled={provinceCode === null}
            onPress={() => setOpen('ward')}
          />
        ) : null}
      </View>
      <TextInput
        value={detail}
        onChangeText={text => apply({ provinceCode, wardCode, detail: text })}
        placeholder="Số nhà, tên đường, thôn/xóm..."
        placeholderTextColor="#A49389"
        accessibilityLabel={`${label}: địa chỉ chi tiết`}
        className={INPUT_CLASS}
        multiline
      />
      {provinceCode === null && value.trim() !== '' ? (
        <Text className="text-[11px] text-amber-700">
          Chọn Tỉnh/Thành phố hiện hành. Địa chỉ trên thẻ có thể còn tên tỉnh cũ
          (trước 1/7/2025).
        </Text>
      ) : null}
      {errorLine}

      <PickerModal
        visible={open === 'province'}
        title="Chọn Tỉnh/Thành phố"
        options={provinceOptions}
        selected={provinceCode === null ? '' : String(provinceCode)}
        searchable
        onSelect={next => {
          apply({ provinceCode: Number(next), wardCode: null, detail })
          setOpen(null)
        }}
        onClose={() => setOpen(null)}
      />
      <PickerModal
        visible={open === 'ward'}
        title="Chọn Phường/Xã"
        options={wardOptions}
        selected={wardCode === null ? '' : String(wardCode)}
        searchable
        onSelect={next => {
          apply({ provinceCode, wardCode: Number(next), detail })
          setOpen(null)
        }}
        onClose={() => setOpen(null)}
      />
    </View>
  )
}
