import React from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from '@/shared/ui/button'
import { shortenHash } from '@/shared/lib/format'
import type { JourneyStep } from '@/domain/types'

export interface TenantActionCardsProps {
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
  handlePayDeposit: () => void
  setShowSignModal: (val: boolean) => void
  handlePayFirstRent: () => void
  toggleHandoverItem: (
    key: 'livingRoom' | 'bedroom' | 'kitchen' | 'bathroom'
  ) => void
  handleConfirmHandover: () => void
  handleWithdrawEscrow: () => void
}

export function TenantActionCards({
  steps,
  handoverChecklist,
  signature,
  setSignature,
  refundDone,
  handlePayDeposit,
  setShowSignModal,
  handlePayFirstRent,
  toggleHandoverItem,
  handleConfirmHandover,
  handleWithdrawEscrow,
}: TenantActionCardsProps): React.ReactElement | null {
  const depositStep = steps.find(s => s.id === 'deposit')
  const contractStep = steps.find(s => s.id === 'contract')
  const paymentStep = steps.find(s => s.id === 'payment')
  const handoverStep = steps.find(s => s.id === 'handover')
  const terminationStep = steps.find(s => s.id === 'termination')

  return (
    <>
      {depositStep?.status === 'current' && (
        <View className="bg-warning-soft border border-warning/30 rounded-2xl p-5 gap-3">
          <Text className="font-display font-bold text-warning text-sm">
            Yêu cầu thanh toán cọc
          </Text>
          <Text className="font-body text-xs text-muted leading-5">
            Vui lòng chuyển khoản tiền đặt cọc giữ chỗ để xác nhận thuê căn hộ
            và mở khóa ký kết hợp đồng.
          </Text>
          <View className="flex-row items-center justify-between border-t border-warning/20 pt-3 mt-1">
            <Text className="font-bold text-base text-warning">
              18.000.000 đ
            </Text>
            <Button onPress={handlePayDeposit}>Thanh toán Demo</Button>
          </View>
        </View>
      )}

      {contractStep?.status === 'current' && (
        <View className="bg-primary-soft border border-primary/20 rounded-2xl p-5 gap-3">
          <Text className="font-display font-bold text-primary text-sm">
            Hợp đồng thuê đang chờ ký
          </Text>
          <Text className="font-body text-xs text-muted leading-5">
            Đặt cọc đã được ghi nhận trên Blockchain. Vui lòng kiểm tra và ký số
            hợp đồng điện tử.
          </Text>
          <Button className="mt-2" onPress={() => setShowSignModal(true)}>
            Đọc và Ký hợp đồng
          </Button>
        </View>
      )}

      {paymentStep?.status === 'current' && (
        <View className="bg-warning-soft border border-warning/30 rounded-2xl p-5 gap-3">
          <Text className="font-display font-bold text-warning text-sm">
            Thanh toán tháng đầu tiên
          </Text>
          <Text className="font-body text-xs text-muted leading-5">
            Vui lòng thanh toán hóa đơn thuê tháng đầu tiên (18.000.000đ) để
            tiến hành nhận nhà và làm biên bản bàn giao.
          </Text>
          <Button className="mt-2" onPress={handlePayFirstRent}>
            Thanh toán ngay (Demo)
          </Button>
        </View>
      )}

      {handoverStep?.status === 'current' && (
        <View className="bg-white border border-border rounded-2xl p-5 gap-4">
          <Text className="font-display font-bold text-fg text-sm">
            Biên bản bàn giao căn hộ
          </Text>
          <Text className="font-body text-xs text-muted leading-5">
            Vui lòng kiểm tra thực tế các khu vực trong căn hộ và xác nhận tình
            trạng trước khi nhận bàn giao khóa.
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
              Chữ ký số (Nhập họ tên của bạn)
            </Text>
            <TextInput
              value={signature}
              onChangeText={setSignature}
              placeholder="Nhập chữ ký điện tử..."
              className="border border-border rounded-xl px-4 py-2 text-xs text-fg bg-surface"
            />
          </View>

          <Button className="w-full mt-2" onPress={handleConfirmHandover}>
            Xác nhận bàn giao & Nhận phòng
          </Button>
        </View>
      )}

      {terminationStep?.status === 'current' && (
        <View className="bg-white border border-border rounded-2xl p-5 gap-4">
          <Text className="font-display font-bold text-fg text-sm">
            Tất toán & Hoàn cọc từ Escrow
          </Text>
          <Text className="font-body text-xs text-muted leading-5">
            Hợp đồng thuê nhà đã đến hạn thanh lý. Khoản đặt cọc ký quỹ (Escrow)
            sẽ được hoàn trả tự động sau khi trừ các chi phí hao mòn nếu có.
          </Text>

          <View className="bg-surface-muted/20 border border-border rounded-xl p-4 gap-2.5">
            <View className="flex-row justify-between">
              <Text className="font-body text-xs text-muted">
                Tiền đặt cọc đã khóa:
              </Text>
              <Text className="font-semibold text-xs text-fg">
                36.000.000 đ
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="font-body text-xs text-muted">
                Khấu hao hao mòn (Wear & Tear):
              </Text>
              <Text className="font-semibold text-xs text-danger">
                -500.000 đ
              </Text>
            </View>
            <View className="flex-row justify-between border-t border-border/60 pt-2.5 mt-1">
              <Text className="font-bold text-xs text-fg">
                Số tiền thực nhận:
              </Text>
              <Text className="font-bold text-xs text-primary">
                35.500.000 đ
              </Text>
            </View>
          </View>

          {refundDone ? (
            <View className="bg-success-soft border border-success/20 rounded-xl p-3 items-center gap-1.5">
              <Ionicons name="checkmark-circle" size={20} color="#6B8E4E" />
              <Text className="font-semibold text-xs text-success">
                Đã hoàn tiền thành công về tài khoản ngân hàng của bạn
              </Text>
              <Text className="font-mono text-[9px] text-muted">
                {shortenHash('0x3f1a2c9b8d74e10b283d97ef8b89d81')}
              </Text>
            </View>
          ) : (
            <Button className="w-full mt-2" onPress={handleWithdrawEscrow}>
              Yêu cầu rút cọc từ Smart Contract
            </Button>
          )}
        </View>
      )}
    </>
  )
}
