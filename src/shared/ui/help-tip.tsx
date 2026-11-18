import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'

export interface HelpTipEntry {
  title: string
  body: string
  /** Các ý chi tiết, hiển thị dạng danh sách dưới phần mô tả. */
  points?: readonly string[]
}

/** Nút "i" mở bảng giải thích; dùng modal để chạm được và đọc được cả đoạn dài. */
export function HelpTip({
  entry,
}: {
  entry: HelpTipEntry
}): React.ReactElement {
  const [open, setOpen] = useState(false)
  const close = (): void => setOpen(false)

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Giải thích: ${entry.title}`}
        hitSlop={10}
        onPress={() => setOpen(true)}
        className="h-11 w-11 items-center justify-center"
      >
        <Ionicons
          name="information-circle-outline"
          size={20}
          color={themeColors.muted}
        />
      </Pressable>
      <Modal
        visible={open}
        animationType="slide"
        transparent
        onRequestClose={close}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="max-h-[80%] rounded-t-3xl bg-surface p-5">
            <View className="mb-3 flex-row items-start justify-between gap-3">
              <Text className="flex-1 font-display text-base font-bold text-fg">
                {entry.title}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Đóng giải thích"
                onPress={close}
                className="h-11 w-11 items-center justify-center rounded-full bg-surface-muted"
              >
                <Ionicons name="close" size={22} color={themeColors.fg} />
              </Pressable>
            </View>
            <ScrollView contentContainerClassName="gap-3 pb-4">
              <Text className="text-sm leading-5 text-fg">{entry.body}</Text>
              {entry.points?.map(point => (
                <View key={point} className="flex-row gap-2">
                  <Text className="text-sm text-muted">•</Text>
                  <Text className="flex-1 text-sm leading-5 text-muted">
                    {point}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  )
}
