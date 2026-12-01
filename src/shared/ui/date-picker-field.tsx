import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { themeColors } from '@/shared/config/theme'
import {
  buildMonthGrid,
  formatIsoAsVietnamese,
  parseCalendarMonth,
  shiftCalendarMonth,
  type CalendarMonth,
} from '@/shared/lib/calendar-grid'
import { cn } from '@/shared/lib/cn'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const

interface DatePickerFieldProps {
  label: string
  /** YYYY-MM-DD */
  value: string
  onChange: (iso: string) => void
  /** Ngày sớm nhất được chọn (YYYY-MM-DD); các ngày trước đó bị làm mờ. */
  minDate?: string | undefined
  hint?: string | undefined
}

/** Chọn ngày bằng lịch, không cần gõ YYYY-MM-DD. Thuần JS nên không phải build lại app. */
export function DatePickerField({
  label,
  value,
  onChange,
  minDate,
  hint,
}: DatePickerFieldProps): React.ReactElement {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<CalendarMonth>(
    () =>
      parseCalendarMonth(value) ??
      parseCalendarMonth(minDate ?? '') ?? {
        year: new Date().getFullYear(),
        month: new Date().getMonth(),
      }
  )
  const grid = useMemo(() => buildMonthGrid(view), [view])

  return (
    <View className="gap-2">
      <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatIsoAsVietnamese(value)}. Chạm để mở lịch`}
        onPress={() => setOpen(prev => !prev)}
        className="min-h-12 flex-row items-center justify-between rounded-xl border border-border bg-surface px-4"
      >
        <Text className="font-body text-sm text-fg">
          {formatIsoAsVietnamese(value)}
        </Text>
        <Ionicons
          name="calendar-outline"
          size={20}
          color={themeColors.primary}
        />
      </Pressable>

      {open ? (
        <View className="gap-2 rounded-xl border border-border bg-surface p-3">
          <View className="flex-row items-center justify-between">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tháng trước"
              onPress={() => setView(prev => shiftCalendarMonth(prev, -1))}
              className="h-10 w-10 items-center justify-center"
            >
              <Ionicons
                name="chevron-back"
                size={20}
                color={themeColors.primary}
              />
            </Pressable>
            <Text className="font-bold text-sm text-fg">
              {`Tháng ${view.month + 1}/${view.year}`}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tháng sau"
              onPress={() => setView(prev => shiftCalendarMonth(prev, 1))}
              className="h-10 w-10 items-center justify-center"
            >
              <Ionicons
                name="chevron-forward"
                size={20}
                color={themeColors.primary}
              />
            </Pressable>
          </View>

          <View className="flex-row">
            {WEEKDAYS.map(day => (
              <Text
                key={day}
                className="flex-1 text-center text-xs font-semibold text-muted"
              >
                {day}
              </Text>
            ))}
          </View>

          {grid.map(week => (
            <View key={week[0]?.iso} className="flex-row">
              {week.map(cell => {
                const disabled = minDate !== undefined && cell.iso < minDate
                const selected = cell.iso === value
                return (
                  <Pressable
                    key={cell.iso}
                    accessibilityRole="button"
                    accessibilityLabel={formatIsoAsVietnamese(cell.iso)}
                    accessibilityState={{ disabled, selected }}
                    disabled={disabled}
                    onPress={() => {
                      onChange(cell.iso)
                      setOpen(false)
                    }}
                    className={cn(
                      'h-10 flex-1 items-center justify-center rounded-lg',
                      selected && 'bg-primary'
                    )}
                  >
                    <Text
                      className={cn(
                        'text-sm',
                        selected ? 'font-bold text-white' : 'text-fg',
                        !cell.inMonth && !selected && 'opacity-40',
                        disabled && 'opacity-25'
                      )}
                    >
                      {cell.day}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          ))}
        </View>
      ) : null}

      {hint ? (
        <Text className="font-body text-xs text-muted">{hint}</Text>
      ) : null}
    </View>
  )
}
