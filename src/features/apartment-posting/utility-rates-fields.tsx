import React from 'react'
import { Text, View } from 'react-native'
import { TextField } from '@/shared/ui/text-field'
import { sanitizeVndDigits } from '@/shared/lib/format'
import {
  nextUtilityRates,
  UTILITY_NOTE,
  UTILITY_NOTE_MAX_LENGTH,
  utilityRatesProblem,
  type UtilityRates,
} from './utility-rates'

type RateField = 'electricityPerKwh' | 'waterPerM3' | 'serviceFeeMonthly'

const RATE_FIELDS: { field: RateField; label: string; testId: string }[] = [
  {
    field: 'electricityPerKwh',
    label: 'Điện (đồng/kWh)',
    testId: 'electricity-rate',
  },
  { field: 'waterPerM3', label: 'Nước (đồng/m³)', testId: 'water-rate' },
  {
    field: 'serviceFeeMonthly',
    label: 'Phí dịch vụ (đồng/tháng)',
    testId: 'service-fee',
  },
]

interface Props {
  duration: number
  rates: UtilityRates | undefined
  onChange: (rates: UtilityRates | undefined) => void
}

export function UtilityRatesFields({
  duration,
  rates,
  onChange,
}: Props): React.ReactElement {
  const problem = utilityRatesProblem(rates)
  return (
    <View
      className="gap-3 rounded-xl border border-border bg-surface-muted p-3"
      testID={`utility-rates-${duration}`}
    >
      <Text className="font-semibold text-xs text-fg">
        Đơn giá điện, nước và dịch vụ (không bắt buộc)
      </Text>
      {RATE_FIELDS.map(({ field, label, testId }) => (
        <TextField
          key={field}
          label={label}
          keyboardType="numeric"
          placeholder="0"
          testID={`${testId}-${duration}`}
          value={rates?.[field] ? String(rates[field]) : ''}
          onChangeText={text =>
            onChange(
              nextUtilityRates(rates, {
                [field]: Number(sanitizeVndDigits(text)) || 0,
              })
            )
          }
        />
      ))}
      <TextField
        label="Ghi chú cách tính"
        placeholder="Ví dụ: tính theo chỉ số công tơ riêng"
        maxLength={UTILITY_NOTE_MAX_LENGTH}
        testID={`utility-note-${duration}`}
        value={rates?.note ?? ''}
        onChangeText={text => onChange(nextUtilityRates(rates, { note: text }))}
      />
      {problem ? (
        <Text
          accessibilityRole="alert"
          className="font-body text-[11px] text-danger"
        >
          {problem}
        </Text>
      ) : null}
      <Text className="font-body text-[11px] leading-4 text-muted">
        {UTILITY_NOTE}
      </Text>
    </View>
  )
}
