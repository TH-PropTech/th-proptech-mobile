import React from 'react'
import { Pressable, Text, TextInput, View, Alert } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from '@/shared/ui/button'
import { shortenHash } from '@/shared/lib/format'
import type { JourneyStep } from '@/domain/types'

export interface LandlordActionCardsProps {
  steps: JourneyStep[]
  handoverChecklist: {
    livingRoom: string
    bedroom: string
    kitchen: string
    bathroom: string
  }
  signature: string
  setSignature: (val: string) => void
  refundDone: boolean
  handleApproveBooking: () => void
  handleConfirmLandlordDeposit: () => void
  setShowSignModal: (val: boolean) => void
  handleConfirmLandlordHandover: () => void
  handleApproveEscrowRelease: () => void
  toggleHandoverItem: (
    key: 'livingRoom' | 'bedroom' | 'kitchen' | 'bathroom'
  ) => void
  onPayFirstRentConfirmed: (updatedSteps: JourneyStep[]) => void
}

export function LandlordActionCards({
  steps,
  handoverChecklist,
  signature,
  setSignature,
  refundDone,
  handleApproveBooking,
  handleConfirmLandlordDeposit,
  setShowSignModal,
  handleConfirmLandlordHandover,
  handleApproveEscrowRelease,
  toggleHandoverItem,
  onPayFirstRentConfirmed,
}: LandlordActionCardsProps): React.ReactElement | null {
  const bookingStep = steps.find(s => s.id === 'booking')
  const depositStep = steps.find(s => s.id === 'deposit')
  const contractStep = steps.find(s => s.id === 'contract')
  const paymentStep = steps.find(s => s.id === 'payment')
  const handoverStep = steps.find(s => s.id === 'handover')
  const terminationStep = steps.find(s => s.id === 'termination')

  return (
    <>
      {bookingStep?.status === 'current' && (
        <View className="bg-accent-soft border border-accent/30 rounded-2xl p-5 gap-3">
          <Text className="font-display font-bold text-accent-DEFAULT text-sm">
            Duyệt yêu cầu lịch xem căn hộ
          </Text>
          <Text className="font-body text-xs text-muted leading-5">
            Khách thuê đang chờ bạn duyệt yêu cầu đặt lịch hẹn xem căn hộ lúc
            14:00 ngày 15/06/2026.
          </Text>
          <View className="flex-row gap-3.5 mt-2">
            <Button
              className="flex-1"
              variant="secondary"
              onPress={() => Alert.alert('Thông báo', 'Đã từ chối lịch hẹn')}
            >
              Từ chối
            </Button>
            <Button
              className="flex-1 bg-accent-DEFAULT"
              onPress={handleApproveBooking}
            >
              Duyệt lịch hẹn
            </Button>
          </View>
        </View>
      )}

      {depositStep?.status === 'current' && (
        <View className="bg-warning-soft border border-warning/30 rounded-2xl p-5 gap-3">
          <Text className="font-display font-bold text-warning text-sm">
            Chờ nhận tiền đặt cọc
          </Text>
          <Text className="font-body text-xs text-muted leading-5">
            Hệ thống đang chờ khách thuê chuyển tiền đặt cọc giữ chỗ 18.000.000đ
            vào Smart Contract khóa Escrow.
          </Text>
          <Button
            className="mt-2 bg-warning"
            onPress={handleConfirmLandlordDeposit}
          >
            Xác nhận nhận cọc (Demo)
          </Button>
        </View>
      )}

      {contractStep?.status === 'current' && (
        <View className="bg-accent-soft border border-accent/20 rounded-2xl p-5 gap-3">
          <Text className="font-display font-bold text-accent-DEFAULT text-sm">
            Hợp đồng cho thuê chờ ký
          </Text>
          <Text className="font-body text-xs text-muted leading-5">
            Khách thuê đã cọc và đang chờ chủ nhà thực hiện ký số xác thực hợp
            đồng để kích hoạt hiệu lực thuê.
          </Text>
          <Button
            className="mt-2 bg-accent-DEFAULT"
            onPress={() => setShowSignModal(true)}
          >
            Đọc và Ký hợp đồng cho thuê
          </Button>
        </View>
      )}

      {paymentStep?.status === 'current' && (
        <View className="bg-warning-soft border border-warning/30 rounded-2xl p-5 gap-3">
          <Text className="font-display font-bold text-warning text-sm">
            Chờ nhận tiền thuê đầu tiên
          </Text>
          <Text className="font-body text-xs text-muted leading-5">
            Đang chờ khách thanh toán hóa đơn thuê nhà tháng đầu tiên
            (18.000.000đ) để làm thủ tục bàn giao chìa khóa.
          </Text>
          <Button
            className="mt-2 bg-warning"
            onPress={() => {
              const updatedSteps = steps.map(s => {
                if (s.id === 'payment') {
                  return {
                    ...s,
                    status: 'completed' as const,
                    proofHash: '0x3f1a2b9c3d4e5f6g',
                    description: 'Đã nhận tiền thuê tháng đầu tiên.',
                  }
                }
                if (s.id === 'handover') {
                  return { ...s, status: 'current' as const }
                }
                return s
              })
              onPayFirstRentConfirmed(updatedSteps)
              Alert.alert(
                'Thành công',
                'Đã xác nhận đã nhận tiền thuê tháng đầu tiên!'
              )
            }}
          >
            Xác nhận đã nhận tiền (Demo)
          </Button>
        </View>
      )}

      {handoverStep?.status === 'current' && (
        <View className="bg-white border border-border rounded-2xl p-5 gap-4">
          <Text className="font-display font-bold text-fg text-sm">
            Biên bản bàn giao cho chủ nhà
          </Text>
          <Text className="font-body text-xs text-muted leading-5">
            Xác nhận tình trạng tài sản nội thất trong phòng cùng với khách thuê
            trước khi bàn giao chìa khóa.
          </Text>

          <View className="gap-2.5">
            {(
              Object.keys(
                handoverChecklist
              ) as (keyof typeof handoverChecklist)[]
            ).map(key => (
              <Pressable
                key={key}
                onPress={() => toggleHandoverItem(key)}
                className="flex-row items-center justify-between p-3 rounded-xl border border-border bg-surface-muted/20"
              >
                <Text className="font-semibold text-xs text-fg">
                  {key === 'livingRoom'
                    ? 'Phòng khách'
                    : key === 'bedroom'
                      ? 'Phòng ngủ'
                      : key === 'kitchen'
                        ? 'Phòng bếp'
                        : 'Nhà vệ sinh'}
                </Text>
                <View className="flex-row items-center gap-2">
                  <Text
                    className={`font-semibold text-xs ${
                      handoverChecklist[key] === 'Tốt'
                        ? 'text-success'
                        : 'text-danger'
                    }`}
                  >
                    {handoverChecklist[key]}
                  </Text>
                  <Ionicons name="swap-horizontal" size={14} color="#A49389" />
                </View>
              </Pressable>
            ))}
          </View>

          <View className="gap-1 mt-1">
            <Text className="font-body text-[10px] text-muted">
              Chữ ký số (Nhập tên chủ nhà)
            </Text>
            <TextInput
              value={signature}
              onChangeText={setSignature}
              placeholder="Ký tên của bạn..."
              className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface"
            />
          </View>

          <Button
            className="w-full mt-2 bg-accent-DEFAULT"
            onPress={handleConfirmLandlordHandover}
          >
            Xác nhận bàn giao & Giao chìa khóa
          </Button>
        </View>
      )}

      {terminationStep?.status === 'current' && (
        <View className="bg-white border border-border rounded-2xl p-5 gap-4">
          <Text className="font-display font-bold text-fg text-sm">
            Tất toán & Duyệt giải tỏa Escrow
          </Text>
          <Text className="font-body text-xs text-muted leading-5">
            Hợp đồng cho thuê đã hết hạn. Duyệt hoàn trả 35.500.000đ tiền cọc từ
            tài khoản ký quỹ (sau khấu hao 500.000đ sửa chữa) về tài khoản ngân
            hàng khách thuê.
          </Text>

          {refundDone ? (
            <View className="bg-success-soft border border-success/20 rounded-xl p-3 items-center gap-1.5">
              <Ionicons name="checkmark-circle" size={20} color="#6B8E4E" />
              <Text className="font-semibold text-xs text-success">
                Đã giải tỏa cọc thành công
              </Text>
              <Text className="font-mono text-[9px] text-muted">
                {shortenHash('0x5q6r7s8t9u0v1w2x')}
              </Text>
            </View>
          ) : (
            <Button
              className="w-full mt-2 bg-accent-DEFAULT"
              onPress={handleApproveEscrowRelease}
            >
              Phê duyệt giải tỏa cọc ký quỹ (Demo)
            </Button>
          )}
        </View>
      )}
    </>
  )
}
