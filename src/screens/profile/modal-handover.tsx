import React from 'react'
import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export interface HandoverChecks {
  livingRoom: string
  bedroom: string
  kitchen: string
  bathroom: string
}

export interface ModalHandoverProps {
  visible: boolean
  onClose: () => void
  handoverChecks: HandoverChecks
  setHandoverChecks: React.Dispatch<React.SetStateAction<HandoverChecks>>
  handleConfirmHandover: () => void
}

export function ModalHandover({
  visible,
  onClose,
  handoverChecks,
  setHandoverChecks,
  handleConfirmHandover,
}: ModalHandoverProps): React.ReactElement {
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 bg-black/60 justify-end">
        <View className="bg-surface rounded-t-3xl p-5 gap-4 h-[75%]">
          <View className="flex-row justify-between items-center border-b border-border pb-3">
            <Text className="font-display font-bold text-sm text-fg">
              Nghiệm thu bàn giao căn hộ
            </Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={20} color="#2B211E" />
            </Pressable>
          </View>

          <ScrollView
            className="flex-1 gap-3"
            showsVerticalScrollIndicator={false}
          >
            {/* Check 1 */}
            <View className="flex-row justify-between items-center py-2.5 border-b border-border/50">
              <View className="flex-1">
                <Text className="font-semibold text-xs text-fg">
                  1. Phòng khách (Sofa, điều hòa)
                </Text>
                <Text className="text-[9px] text-muted mt-0.5">
                  Tình trạng trang thiết bị chung
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  setHandoverChecks({ ...handoverChecks, livingRoom: 'good' })
                }
                className={`px-3 py-1.5 rounded-lg border ${
                  handoverChecks.livingRoom === 'good'
                    ? 'bg-success border-success'
                    : 'border-border bg-surface'
                }`}
              >
                <Text
                  className={`font-bold text-[9px] ${handoverChecks.livingRoom === 'good' ? 'text-white' : 'text-fg'}`}
                >
                  Tốt
                </Text>
              </Pressable>
            </View>

            {/* Check 2 */}
            <View className="flex-row justify-between items-center py-2.5 border-b border-border/50">
              <View className="flex-1">
                <Text className="font-semibold text-xs text-fg">
                  2. Phòng ngủ (Giường, rèm)
                </Text>
                <Text className="text-[9px] text-muted mt-0.5">
                  Tình trạng nệm và giường tủ
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  setHandoverChecks({ ...handoverChecks, bedroom: 'good' })
                }
                className={`px-3 py-1.5 rounded-lg border ${
                  handoverChecks.bedroom === 'good'
                    ? 'bg-success border-success'
                    : 'border-border bg-surface'
                }`}
              >
                <Text
                  className={`font-bold text-[9px] ${handoverChecks.bedroom === 'good' ? 'text-white' : 'text-fg'}`}
                >
                  Tốt
                </Text>
              </Pressable>
            </View>

            {/* Check 3 */}
            <View className="flex-row justify-between items-center py-2.5 border-b border-border/50">
              <View className="flex-1">
                <Text className="font-semibold text-xs text-fg">
                  3. Phòng bếp (Tủ lạnh, bếp từ)
                </Text>
                <Text className="text-[9px] text-muted mt-0.5">
                  Nội thất bếp ga, nước chậu rửa
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  setHandoverChecks({ ...handoverChecks, kitchen: 'good' })
                }
                className={`px-3 py-1.5 rounded-lg border ${
                  handoverChecks.kitchen === 'good'
                    ? 'bg-success border-success'
                    : 'border-border bg-surface'
                }`}
              >
                <Text
                  className={`font-bold text-[9px] ${handoverChecks.kitchen === 'good' ? 'text-white' : 'text-fg'}`}
                >
                  Tốt
                </Text>
              </Pressable>
            </View>

            {/* Check 4 */}
            <View className="flex-row justify-between items-center py-2.5 border-b border-border/50">
              <View className="flex-1">
                <Text className="font-semibold text-xs text-fg">
                  4. Nhà vệ sinh (Bình nước nóng)
                </Text>
                <Text className="text-[9px] text-muted mt-0.5">
                  Vòi hoa sen, chậu rửa vệ sinh
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  setHandoverChecks({ ...handoverChecks, bathroom: 'good' })
                }
                className={`px-3 py-1.5 rounded-lg border ${
                  handoverChecks.bathroom === 'good'
                    ? 'bg-success border-success'
                    : 'border-border bg-surface'
                }`}
              >
                <Text
                  className={`font-bold text-[9px] ${handoverChecks.bathroom === 'good' ? 'text-white' : 'text-fg'}`}
                >
                  Tốt
                </Text>
              </Pressable>
            </View>
          </ScrollView>

          <View className="bg-success-soft border border-success/20 p-2.5 rounded-xl">
            <Text className="font-bold text-[9px] text-success leading-4">
              Bằng việc ký số, bạn xác nhận phòng trống đúng trạng thái cam kết.
              Biên bản được băm ghi blockchain.
            </Text>
          </View>

          <View className="flex-row gap-3">
            <Pressable
              onPress={onClose}
              className="bg-surface-muted border border-border rounded-xl py-2.5 flex-1 items-center"
            >
              <Text className="font-bold text-xs text-fg">Hủy</Text>
            </Pressable>
            <Pressable
              onPress={handleConfirmHandover}
              className="bg-primary rounded-xl py-2.5 flex-1 items-center"
            >
              <Text className="font-bold text-xs text-white">
                Ký & Nhận phòng
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}
