import { useState, type ReactElement } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { themeColors } from '@/shared/config/theme'

export interface TechnicalRow {
  label: string
  value: string
}

/** Khối "Thông tin chi tiết" gập đóng sẵn: nơi duy nhất được hiện mã/id/mã xác thực thô. */
export function TechnicalDetails({
  rows,
}: {
  rows: readonly TechnicalRow[]
}): ReactElement | null {
  const [open, setOpen] = useState(false)
  if (rows.length === 0) return null
  return (
    <View className="rounded-2xl border border-border bg-surface-muted">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(current => !current)}
        className="min-h-11 flex-row items-center justify-between gap-2 px-4"
      >
        <Text className="text-xs font-bold text-fg">Thông tin chi tiết</Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={themeColors.muted}
        />
      </Pressable>
      {open ? (
        <View className="gap-1.5 px-4 pb-3">
          {rows.map(row => (
            <Text
              key={row.label}
              selectable
              className="font-mono text-[11px] text-muted"
            >
              {row.label}: {row.value}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  )
}
