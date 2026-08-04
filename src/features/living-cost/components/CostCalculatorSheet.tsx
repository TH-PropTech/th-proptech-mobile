import React, { useState } from 'react'
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import {
  calculateLivingCostMobile,
  type MobileLivingCostResult,
} from '../api/living-cost-api'
import { useApp } from '@/hooks/use-app'
import { themeColors } from '@/shared/config/theme'

interface CostCalculatorSheetProps {
  visible: boolean
  initialRent?: number
  onClose: () => void
}

export const CostCalculatorSheet: React.FC<CostCalculatorSheetProps> = ({
  visible,
  initialRent = 10000000,
  onClose,
}) => {
  const { showToast } = useApp()
  const [rent, setRent] = useState(String(initialRent))
  const [occupants, setOccupants] = useState('2')
  const [serviceFee, setServiceFee] = useState('500000')
  const [parkingFee, setParkingFee] = useState('150000')
  const [result, setResult] = useState<MobileLivingCostResult | null>(null)
  const [loading, setLoading] = useState(false)

  const handleCalculate = async (): Promise<void> => {
    try {
      setLoading(true)
      const res = await calculateLivingCostMobile({
        monthlyRent: Number(rent) || 0,
        occupants: Number(occupants) || 1,
        serviceFee: Number(serviceFee) || 0,
        parkingFee: Number(parkingFee) || 0,
      })
      setResult(res)
      showToast('Đã tính xong tổng chi phí sinh hoạt', 'success')
    } catch (error: unknown) {
      showToast(
        error instanceof Error ? error.message : 'Không thể tính chi phí',
        'error'
      )
    } finally {
      setLoading(false)
    }
  }

  const formatVND = (val: number): string => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(val)
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-surface rounded-t-3xl p-5 max-h-[80%]">
          <View className="flex-row items-center justify-between pb-4 border-b border-border">
            <Text className="font-bold text-base text-fg">
              Tính chi phí sinh hoạt
            </Text>
            <Pressable onPress={onClose} className="p-1">
              <Ionicons name="close" size={22} color={themeColors.muted} />
            </Pressable>
          </View>

          <ScrollView className="my-3">
            <Text className="font-bold text-xs text-muted mb-1">
              Giá thuê nhà (VND/tháng)
            </Text>
            <TextInput
              className="border border-border rounded-xl p-3 text-xs text-fg bg-surface-muted/20 mb-3"
              keyboardType="numeric"
              value={rent}
              onChangeText={setRent}
            />

            <Text className="font-bold text-xs text-muted mb-1">
              Số người ở
            </Text>
            <TextInput
              className="border border-border rounded-xl p-3 text-xs text-fg bg-surface-muted/20 mb-3"
              keyboardType="numeric"
              value={occupants}
              onChangeText={setOccupants}
            />

            <Text className="font-bold text-xs text-muted mb-1">
              Phí dịch vụ chung cư
            </Text>
            <TextInput
              className="border border-border rounded-xl p-3 text-xs text-fg bg-surface-muted/20 mb-3"
              keyboardType="numeric"
              value={serviceFee}
              onChangeText={setServiceFee}
            />

            <Text className="font-bold text-xs text-muted mb-1">
              Phí gửi xe
            </Text>
            <TextInput
              className="border border-border rounded-xl p-3 text-xs text-fg bg-surface-muted/20 mb-3"
              keyboardType="numeric"
              value={parkingFee}
              onChangeText={setParkingFee}
            />

            <Pressable
              className="bg-primary rounded-xl py-3 items-center active:opacity-90 mt-2"
              onPress={handleCalculate}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={themeColors.onPrimary} size="small" />
              ) : (
                <Text className="font-bold text-xs text-white">
                  Tính toán chi tiết
                </Text>
              )}
            </Pressable>

            {result && (
              <View className="bg-accent-soft/60 border border-accent rounded-2xl p-4 mt-4">
                <Text className="text-xs text-fg font-medium">
                  Tổng ước tính sinh hoạt:
                </Text>
                <Text className="text-xl font-bold text-primary my-1">
                  {formatVND(result.totalEstimate?.mid || 0)}
                </Text>
                <Text className="text-[11px] text-muted">
                  Điện: ~{formatVND(result.electricityEstimate?.mid || 0)} |
                  Nước: ~{formatVND(result.waterEstimate?.mid || 0)}
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
