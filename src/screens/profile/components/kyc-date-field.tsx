import * as React from 'react'
import { Text, View } from 'react-native'
import {
  daysInMonth,
  joinDmy,
  splitDmy,
  yearRange,
  type DateParts,
} from '../lib/kyc-date-parts'
import { KycSelectField } from './kyc-select-field'
import { PickerModal, type PickerOption } from './kyc-picker-modal'

interface KycDateFieldProps {
  label: string
  /** `DD/MM/YYYY`; '' until all three parts are chosen. */
  value: string
  onChange: (value: string) => void
  minYear: number
  maxYear: number
  error?: string | undefined
}

type OpenPicker = 'day' | 'month' | 'year' | null

const MONTH_OPTIONS: PickerOption[] = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: `Tháng ${i + 1}`,
}))

/**
 * Day, month and year pickers. Prefilled from the OCR value; once the user picks
 * anything, the pickers own the parts and only a complete, real date is reported.
 */
export function KycDateField({
  label,
  value,
  onChange,
  minYear,
  maxYear,
  error,
}: KycDateFieldProps): React.ReactElement {
  const [edits, setEdits] = React.useState<DateParts | null>(null)
  const [open, setOpen] = React.useState<OpenPicker>(null)
  const parts = edits ?? splitDmy(value)

  const dayOptions = React.useMemo<PickerOption[]>(
    () =>
      Array.from({ length: daysInMonth(parts.month, parts.year) }, (_, i) => ({
        value: String(i + 1),
        label: String(i + 1),
      })),
    [parts.month, parts.year]
  )
  const yearOptions = React.useMemo<PickerOption[]>(
    () =>
      yearRange(minYear, maxYear).map(year => ({
        value: String(year),
        label: String(year),
      })),
    [minYear, maxYear]
  )

  const apply = (next: DateParts): void => {
    const day =
      next.day === null
        ? null
        : Math.min(next.day, daysInMonth(next.month, next.year))
    const clamped = { ...next, day }
    setEdits(clamped)
    onChange(joinDmy(clamped))
    setOpen(null)
  }

  return (
    <View className="gap-1">
      <Text className="font-body text-[10px] text-muted">{label}</Text>
      <View className="flex-row gap-2">
        <KycSelectField
          valueLabel={parts.day === null ? '' : String(parts.day)}
          placeholder="Ngày"
          invalid={Boolean(error)}
          onPress={() => setOpen('day')}
        />
        <KycSelectField
          valueLabel={parts.month === null ? '' : `Tháng ${parts.month}`}
          placeholder="Tháng"
          invalid={Boolean(error)}
          onPress={() => setOpen('month')}
        />
        <KycSelectField
          valueLabel={parts.year === null ? '' : String(parts.year)}
          placeholder="Năm"
          invalid={Boolean(error)}
          onPress={() => setOpen('year')}
        />
      </View>
      {error ? (
        <Text
          accessibilityRole="alert"
          className="text-[11px] font-semibold text-danger"
        >
          {error}
        </Text>
      ) : null}

      <PickerModal
        visible={open === 'day'}
        title="Chọn ngày"
        options={dayOptions}
        selected={parts.day === null ? '' : String(parts.day)}
        onSelect={v => apply({ ...parts, day: Number(v) })}
        onClose={() => setOpen(null)}
      />
      <PickerModal
        visible={open === 'month'}
        title="Chọn tháng"
        options={MONTH_OPTIONS}
        selected={parts.month === null ? '' : String(parts.month)}
        onSelect={v => apply({ ...parts, month: Number(v) })}
        onClose={() => setOpen(null)}
      />
      <PickerModal
        visible={open === 'year'}
        title="Chọn năm"
        options={yearOptions}
        selected={parts.year === null ? '' : String(parts.year)}
        searchable
        onSelect={v => apply({ ...parts, year: Number(v) })}
        onClose={() => setOpen(null)}
      />
    </View>
  )
}
