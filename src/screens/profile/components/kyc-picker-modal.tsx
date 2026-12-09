import * as React from 'react'
import { FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { cn } from '@/shared/lib/cn'
import { KeyboardSafeView } from '@/shared/ui/keyboard-safe-view'

export interface PickerOption {
  value: string
  label: string
}

interface PickerModalProps {
  visible: boolean
  title: string
  options: readonly PickerOption[]
  selected: string
  /** Show a search box (long lists such as provinces and wards). */
  searchable?: boolean
  onSelect: (value: string) => void
  onClose: () => void
}

function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
}

/** Bottom-sheet list picker, plain React Native so it needs no native date or select module. */
export function PickerModal({
  visible,
  title,
  options,
  selected,
  searchable = false,
  onSelect,
  onClose,
}: PickerModalProps): React.ReactElement {
  const [query, setQuery] = React.useState('')

  const shown = React.useMemo(() => {
    const wanted = fold(query.trim())
    if (!searchable || !wanted) return options
    return options.filter(option => fold(option.label).includes(wanted))
  }, [options, query, searchable])

  const close = (): void => {
    setQuery('')
    onClose()
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={close}
    >
      <KeyboardSafeView className="flex-1 justify-end bg-black/40">
        <View className="max-h-[75%] gap-3 rounded-t-3xl bg-white p-4">
          <View className="flex-row items-center justify-between">
            <Text className="font-display text-sm font-bold text-fg">
              {title}
            </Text>
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel="Đóng"
              className="h-9 w-9 items-center justify-center"
            >
              <Ionicons name="close" size={20} color="#8E7A6E" />
            </Pressable>
          </View>

          {searchable ? (
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Tìm kiếm..."
              placeholderTextColor="#A49389"
              autoCorrect={false}
              accessibilityLabel={`Tìm ${title}`}
              className="min-h-11 rounded-xl border border-border bg-surface px-4 text-sm text-fg"
            />
          ) : null}

          <FlatList
            data={shown}
            keyExtractor={option => option.value}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <Text className="py-6 text-center text-xs text-muted">
                Không tìm thấy kết quả
              </Text>
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  setQuery('')
                  onSelect(item.value)
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: item.value === selected }}
                className={cn(
                  'min-h-11 justify-center rounded-lg px-3',
                  item.value === selected && 'bg-[#FCEBD4]'
                )}
              >
                <Text
                  className={cn(
                    'text-sm',
                    item.value === selected
                      ? 'font-bold text-[#C65A3A]'
                      : 'text-fg'
                  )}
                >
                  {item.label}
                </Text>
              </Pressable>
            )}
          />
        </View>
      </KeyboardSafeView>
    </Modal>
  )
}
