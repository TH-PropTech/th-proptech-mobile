import React from 'react'
import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Badge } from '@/shared/ui/badge'
import { Property } from './types'

export interface ModalPropertySelectorProps {
  visible: boolean
  onClose: () => void
  properties: Property[]
  activePropertyId: string
  onSelectProperty: (id: string) => void
}

export function ModalPropertySelector({
  visible,
  onClose,
  properties,
  activePropertyId,
  onSelectProperty,
}: ModalPropertySelectorProps): React.ReactElement {
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-surface rounded-t-3xl p-5 gap-4 h-[40%]">
          <View className="flex-row justify-between items-center border-b border-border pb-3">
            <Text className="font-display font-bold text-sm text-fg">
              Danh sách căn hộ cho thuê
            </Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={20} color="#2B211E" />
            </Pressable>
          </View>

          <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
            <View className="gap-2.5">
              {properties.map(p => (
                <Pressable
                  key={p.id}
                  onPress={() => onSelectProperty(p.id)}
                  className={`p-3.5 rounded-xl border flex-row justify-between items-center ${
                    activePropertyId === p.id
                      ? 'border-primary bg-primary-soft/40'
                      : 'border-border bg-surface'
                  }`}
                >
                  <View className="flex-1 pr-2">
                    <Text className="font-semibold text-xs text-fg">
                      {p.name}
                    </Text>
                    <Text className="text-[10px] text-muted mt-0.5">
                      Mã hợp đồng: {p.code}
                    </Text>
                  </View>
                  <Badge
                    variant={
                      p.status === 'Đang thuê'
                        ? 'success'
                        : p.status === 'Đang chờ cọc'
                          ? 'warning'
                          : 'muted'
                    }
                  >
                    {p.status}
                  </Badge>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
