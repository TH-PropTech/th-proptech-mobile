import React from 'react'
import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Badge } from '@/shared/ui/badge'
import { Property } from './types'

export interface ModalHandoverArchiveProps {
  visible: boolean
  onClose: () => void
  role: 'tenant' | 'landlord'
  activeProperty: Property
}

export function ModalHandoverArchive({
  visible,
  onClose,
  role,
  activeProperty,
}: ModalHandoverArchiveProps): React.ReactElement {
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 bg-black/60 justify-end">
        <View className="bg-surface rounded-t-3xl p-5 gap-4 h-[65%]">
          <View className="flex-row justify-between items-center border-b border-border pb-3">
            <View className="flex-1 pr-2">
              <Text className="font-display font-bold text-sm text-fg">
                Biên bản bàn giao đã ký số
              </Text>
              <Text className="text-[9px] text-muted">
                Hợp đồng:{' '}
                {role === 'tenant' ? 'CTR-2026-0048' : activeProperty.code}
              </Text>
            </View>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={20} color="#2B211E" />
            </Pressable>
          </View>

          <ScrollView
            className="flex-1 gap-2.5"
            showsVerticalScrollIndicator={false}
          >
            <View className="border border-border rounded-xl p-3 bg-surface-muted/30 gap-1.5">
              <Text
                className="font-mono text-[8px] text-primary truncate"
                numberOfLines={1}
              >
                TXID:
                5c9f9a9213cd990112d430a0be1c99f1a2098bcfd8e9f0a1b2c3d4e5f6g7h8i
              </Text>
              <Text className="text-[9px] text-muted leading-3.5">
                Đã băm mã hóa đồng xác nhận chữ ký số Fabric X.509 an toàn vào
                lúc 10/06/2026 17:30 của cả 2 bên.
              </Text>
            </View>

            <View className="divide-y divide-border/60 border border-border rounded-xl overflow-hidden bg-surface">
              <View className="flex-row justify-between p-3">
                <Text className="font-semibold text-xs text-fg">
                  1. Phòng khách (Sofa, điều hòa)
                </Text>
                <Badge variant="success">Tốt</Badge>
              </View>
              <View className="flex-row justify-between p-3">
                <Text className="font-semibold text-xs text-fg">
                  2. Phòng ngủ (Giường, rèm)
                </Text>
                <Badge variant="success">Tốt</Badge>
              </View>
              <View className="flex-row justify-between p-3">
                <Text className="font-semibold text-xs text-fg">
                  3. Phòng bếp (Bếp, tủ lạnh)
                </Text>
                <Badge variant="success">Tốt</Badge>
              </View>
              <View className="flex-row justify-between p-3">
                <Text className="font-semibold text-xs text-fg">
                  4. Nhà vệ sinh (Bình nước nóng)
                </Text>
                <Badge variant="success">Tốt</Badge>
              </View>
            </View>
          </ScrollView>

          <Pressable
            onPress={onClose}
            className="bg-primary rounded-xl py-3 items-center active:opacity-90"
          >
            <Text className="font-bold text-xs text-white">Đóng biên bản</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}
