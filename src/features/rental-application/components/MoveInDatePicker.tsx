import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import {
  addDays,
  buildMonthGrid,
  formatMoveInDate,
  fromMoveInIsoDate,
  isSelectableMoveInDay,
  MOVE_IN_QUICK_PICKS,
  MOVE_IN_WEEKDAY_LABELS,
  startOfDay,
  toMoveInIsoDate,
} from './rental-application-move-in-date'

interface MoveInDatePickerProps {
  label: string
  /** `yyyy-mm-dd`, hoặc rỗng khi chưa chọn. */
  value: string
  onChange: (isoDate: string) => void
}

export function MoveInDatePicker({
  label,
  value,
  onChange,
}: MoveInDatePickerProps): React.ReactElement {
  const today = startOfDay(new Date())
  const selected = fromMoveInIsoDate(value)
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => {
    const base = selected ?? today
    return { year: base.getFullYear(), month: base.getMonth() }
  })

  const isCurrentMonth =
    view.year === today.getFullYear() && view.month === today.getMonth()
  const weeks = buildMonthGrid(view.year, view.month)

  const shiftMonth = (delta: number): void => {
    const next = new Date(view.year, view.month + delta, 1)
    setView({ year: next.getFullYear(), month: next.getMonth() })
  }

  const choose = (date: Date): void => {
    onChange(toMoveInIsoDate(date))
    setView({ year: date.getFullYear(), month: date.getMonth() })
    setOpen(false)
  }

  return (
    <View className="gap-1.5">
      <Text className="text-xs font-semibold text-muted">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected ? formatMoveInDate(selected) : 'chưa chọn'}`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(current => !current)}
        className="min-h-12 flex-row items-center justify-between rounded-xl border border-border bg-surface-muted px-3"
      >
        <Text className={selected ? 'text-sm text-fg' : 'text-sm text-muted'}>
          {selected ? formatMoveInDate(selected) : 'Chọn ngày chuyển vào'}
        </Text>
        <Ionicons name="calendar-outline" size={20} color={themeColors.muted} />
      </Pressable>

      <View className="flex-row flex-wrap gap-2">
        {MOVE_IN_QUICK_PICKS.map(pick => (
          <Pressable
            key={pick.days}
            accessibilityRole="button"
            accessibilityLabel={`Chọn ngày chuyển vào: ${pick.label}`}
            onPress={() => choose(addDays(new Date(), pick.days))}
            className="min-h-11 items-center justify-center rounded-full border border-border bg-surface-muted px-4"
          >
            <Text className="text-xs font-semibold text-fg">{pick.label}</Text>
          </Pressable>
        ))}
      </View>

      {open ? (
        <View className="gap-2 rounded-xl border border-border p-3">
          <View className="flex-row items-center justify-between">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tháng trước"
              disabled={isCurrentMonth}
              onPress={() => shiftMonth(-1)}
              className="h-11 w-11 items-center justify-center rounded-lg bg-surface-muted disabled:opacity-40"
            >
              <Ionicons name="chevron-back" size={18} color={themeColors.fg} />
            </Pressable>
            <Text className="text-sm font-bold text-fg">
              Tháng {view.month + 1}/{view.year}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tháng sau"
              onPress={() => shiftMonth(1)}
              className="h-11 w-11 items-center justify-center rounded-lg bg-surface-muted"
            >
              <Ionicons
                name="chevron-forward"
                size={18}
                color={themeColors.fg}
              />
            </Pressable>
          </View>

          <View className="flex-row">
            {MOVE_IN_WEEKDAY_LABELS.map(weekday => (
              <Text
                key={weekday}
                className="flex-1 text-center text-xs font-semibold text-muted"
              >
                {weekday}
              </Text>
            ))}
          </View>

          {weeks.map((week, weekIndex) => (
            <View
              key={`${view.year}-${view.month}-${weekIndex}`}
              className="flex-row"
            >
              {week.map((day, dayIndex) => {
                if (day === null) {
                  return <View key={dayIndex} className="h-11 flex-1" />
                }
                const date = new Date(view.year, view.month, day)
                const selectable = isSelectableMoveInDay(date, today)
                const isSelected =
                  selected !== null &&
                  toMoveInIsoDate(selected) === toMoveInIsoDate(date)
                return (
                  <Pressable
                    key={dayIndex}
                    accessibilityRole="button"
                    accessibilityLabel={`Ngày ${formatMoveInDate(date)}`}
                    accessibilityState={{
                      disabled: !selectable,
                      selected: isSelected,
                    }}
                    disabled={!selectable}
                    onPress={() => choose(date)}
                    className="h-11 flex-1 items-center justify-center"
                  >
                    <View
                      className={
                        isSelected
                          ? 'h-10 w-10 items-center justify-center rounded-full bg-primary'
                          : 'h-10 w-10 items-center justify-center rounded-full'
                      }
                    >
                      <Text
                        className={
                          isSelected
                            ? 'text-sm font-bold text-on-primary'
                            : selectable
                              ? 'text-sm text-fg'
                              : 'text-sm text-muted opacity-40'
                        }
                      >
                        {day}
                      </Text>
                    </View>
                  </Pressable>
                )
              })}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}
