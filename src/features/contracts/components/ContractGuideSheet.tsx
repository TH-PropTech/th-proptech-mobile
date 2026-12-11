import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import { CONTRACT_GUIDE_SECTIONS } from '../lib/contract-guide'

/** Nút "Hướng dẫn" ở đầu màn hợp đồng; mở bảng giải thích từng trường hợp của vòng đời hợp đồng. */
export function ContractGuideSheet({
  variant = 'text',
}: {
  variant?: 'text' | 'icon'
}): React.ReactElement {
  const [open, setOpen] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const close = (): void => setOpen(false)

  return (
    <>
      {variant === 'icon' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hướng dẫn các trường hợp của hợp đồng"
          onPress={() => setOpen(true)}
          className="h-11 w-11 items-center justify-center rounded-full border border-border bg-surface active:bg-surface-muted"
        >
          <Ionicons
            name="help-circle-outline"
            size={21}
            color={themeColors.fg}
          />
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hướng dẫn các trường hợp của hợp đồng"
          onPress={() => setOpen(true)}
          className="min-h-11 flex-row items-center gap-1.5 self-start rounded-full border border-border bg-surface px-3"
        >
          <Ionicons
            name="information-circle-outline"
            size={18}
            color={themeColors.muted}
          />
          <Text className="text-xs font-semibold text-muted">Hướng dẫn</Text>
        </Pressable>
      )}
      <Modal
        visible={open}
        animationType="slide"
        transparent
        onRequestClose={close}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="max-h-[90%] rounded-t-3xl bg-surface p-5">
            <View className="mb-3 flex-row items-start justify-between gap-3">
              <View className="flex-1 gap-1">
                <Text className="font-display text-lg font-bold text-fg">
                  Hướng dẫn các trường hợp của hợp đồng
                </Text>
                <Text className="text-xs leading-4 text-muted">
                  Khi nào được làm gì và hệ thống xử lý ra sao ở từng bước.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Đóng hướng dẫn"
                onPress={close}
                className="h-11 w-11 items-center justify-center rounded-full bg-surface-muted"
              >
                <Ionicons name="close" size={22} color={themeColors.fg} />
              </Pressable>
            </View>
            <ScrollView contentContainerClassName="gap-2 pb-4">
              {CONTRACT_GUIDE_SECTIONS.map(section => {
                const expanded = expandedId === section.id
                return (
                  <View
                    key={section.id}
                    className="rounded-xl border border-border bg-surface-muted"
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded }}
                      onPress={() =>
                        setExpandedId(expanded ? null : section.id)
                      }
                      className="min-h-12 flex-row items-center justify-between gap-2 px-3 py-2"
                    >
                      <Text className="flex-1 text-sm font-bold text-fg">
                        {section.title}
                      </Text>
                      <Ionicons
                        name={expanded ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color={themeColors.muted}
                      />
                    </Pressable>
                    {expanded ? (
                      <View className="gap-2 px-3 pb-3">
                        <Text className="text-sm font-medium leading-5 text-fg">
                          {section.summary}
                        </Text>
                        {section.points.map(point => (
                          <View key={point} className="flex-row gap-2">
                            <Text className="text-sm text-muted">•</Text>
                            <Text className="flex-1 text-sm leading-5 text-muted">
                              {point}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </View>
                )
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  )
}
