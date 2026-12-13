import React, { useState } from 'react'
import { Modal, Pressable, Text, TextInput, View, Alert } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from '@/shared/ui/button'
import { themeColors } from '@/shared/config/theme'
import type { Booking, JourneyStep } from '@/domain/types'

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
  pendingBooking?: Booking | null
  handleApproveBooking: () => void | Promise<void>
  handleRejectBooking?: (reason: string) => void | Promise<void>
  handleConfirmLandlordDeposit: () => void
  setShowSignModal: (val: boolean) => void
  handleConfirmLandlordHandover: () => void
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
  pendingBooking,
  handleApproveBooking,
  handleRejectBooking,
  handleConfirmLandlordDeposit,
  setShowSignModal,
  handleConfirmLandlordHandover,
  toggleHandoverItem,
  onPayFirstRentConfirmed,
}: LandlordActionCardsProps): React.ReactElement | null {
  const bookingStep = steps.find(s => s.id === 'booking')
  const depositStep = steps.find(s => s.id === 'deposit')
  const contractStep = steps.find(s => s.id === 'contract')
  const paymentStep = steps.find(s => s.id === 'payment')
  const handoverStep = steps.find(s => s.id === 'handover')

  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectReason, setRejectReason] = useState('')

  return (
    <>
      {bookingStep?.status === 'current' && (
        <View className="bg-accent-soft border border-accent/30 rounded-2xl p-5 gap-3">
          <Text className="font-display font-bold text-accent-DEFAULT text-sm">
            Duyệt yêu cầu lịch xem căn hộ
          </Text>
          <Text className="font-body text-xs text-muted leading-5">
            {pendingBooking
              ? `Khách thuê đang chờ bạn duyệt lịch hẹn xem "${pendingBooking.propertyTitle}" lúc ${pendingBooking.visitAt}.`
              : 'Khách thuê đang chờ bạn duyệt yêu cầu đặt lịch hẹn xem căn hộ.'}
          </Text>
          <View className="flex-row gap-3.5 mt-2">
            <Button
              className="flex-1"
              variant="secondary"
              onPress={() => setShowRejectModal(true)}
            >
              Từ chối
            </Button>
            <Button
              className="flex-1 bg-accent-DEFAULT"
              onPress={() => void handleApproveBooking()}
            >
              Duyệt lịch hẹn
            </Button>
          </View>
        </View>
      )}

      <Modal
        visible={showRejectModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRejectModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-center px-5">
          <View className="bg-surface rounded-2xl p-5 gap-3 border border-border">
            <Text className="font-display font-bold text-base text-fg">
              Từ chối lịch hẹn
            </Text>
            <Text className="text-xs text-muted">
              Vui lòng nhập lý do từ chối để khách thuê nắm được thông tin.
            </Text>
            <TextInput
              value={rejectReason}
              onChangeText={setRejectReason}
              placeholder="Nhập lý do từ chối..."
              multiline
              numberOfLines={3}
              className="border border-border rounded-xl p-3 text-sm text-fg bg-white min-h-[80px]"
              textAlignVertical="top"
            />
            <View className="flex-row gap-3 mt-1">
              <Button
                className="flex-1"
                variant="secondary"
                onPress={() => {
                  setShowRejectModal(false)
                  setRejectReason('')
                }}
              >
                Hủy
              </Button>
              <Button
                className="flex-1"
                onPress={() => {
                  const trimmed = rejectReason.trim()
                  if (!trimmed) {
                    Alert.alert('Lưu ý', 'Vui lòng nhập lý do từ chối.')
                    return
                  }
                  setShowRejectModal(false)
                  setRejectReason('')
                  if (handleRejectBooking) {
                    void handleRejectBooking(trimmed)
                  }
                }}
              >
                Xác nhận
              </Button>
            </View>
          </View>
        </View>
      </Modal>

      {depositStep?.status === 'current' && (
        <View className="bg-warning-soft border border-warning/30 rounded-2xl p-5 gap-3">
          <Text className="font-display font-bold text-warning text-sm">
            Chờ nhận tiền đặt cọc
          </Text>
          <Text className="font-body text-xs text-muted leading-5">
            Hệ thống đang chờ khách thuê chuyển tiền đặt cọc giữ chỗ 18.000.000đ
            qua cổng thanh toán của hợp đồng.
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
            Biên bản bàn giao căn hộ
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
                  <Ionicons
                    name="swap-horizontal"
                    size={14}
                    color={themeColors.subtle}
                  />
                </View>
              </Pressable>
            ))}
          </View>

          <View className="gap-1 mt-1">
            <Text className="font-body text-[10px] text-muted">
              Xác nhận bằng họ tên
            </Text>
            <TextInput
              value={signature}
              onChangeText={setSignature}
              placeholder="Nhập họ tên đầy đủ để ký xác nhận..."
              placeholderTextColor={themeColors.subtle}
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
    </>
  )
}
