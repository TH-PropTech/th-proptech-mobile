import { useState } from 'react'
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from '@/shared/ui/button'
import { formatCurrency, shortenHash } from '@/shared/lib/format'
import { MobileContractTrustPanel } from '@/features/contracts/components/contract-trust-panel'
import { bookingStatusLabel, isBookingCancellable } from './booking-status'

export interface TxData {
  id: string
  propertyTitle?: string
  visitAt?: string
  method?: string
  consultant?: string
  code?: string
  monthlyRent?: number
  deposit?: number
  signedByTenant?: boolean
  blockchainAddress?: string
  title?: string
  amount?: number
  dueDate?: string
  status?: string
  transactionHash?: string
}

interface TransactionDetailsModalProps {
  visible: boolean
  tx: {
    type: 'booking' | 'contract' | 'payment'
    data: TxData
  } | null
  onClose: () => void
  /** Có khi người xem là khách thuê: hiện nút hủy cho lịch còn chờ hoặc đã xác nhận. */
  onCancelBooking?: ((bookingId: string) => Promise<void>) | undefined
}

export function TransactionDetailsModal({
  visible,
  tx,
  onClose,
  onCancelBooking,
}: TransactionDetailsModalProps): React.ReactElement {
  const [cancelling, setCancelling] = useState(false)
  if (!tx) return <></>

  const confirmCancel = (): void => {
    if (!onCancelBooking) return
    Alert.alert(
      'Hủy lịch hẹn?',
      `Lịch xem "${tx.data.propertyTitle ?? 'căn hộ'}" lúc ${tx.data.visitAt ?? ''} sẽ bị hủy và chủ nhà được thông báo.`,
      [
        { text: 'Không', style: 'cancel' },
        {
          text: 'Hủy lịch',
          style: 'destructive',
          onPress: (): void => {
            setCancelling(true)
            onCancelBooking(tx.data.id)
              .catch((err: unknown) => {
                Alert.alert(
                  'Không thể hủy lịch hẹn',
                  err instanceof Error && err.message
                    ? err.message
                    : 'Vui lòng thử lại sau!'
                )
              })
              .finally(() => setCancelling(false))
          },
        },
      ]
    )
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <View className="bg-surface rounded-t-[32px] p-6 gap-6 max-h-[80%]">
          <View className="flex-row items-center justify-between border-b border-border pb-4">
            <Text className="font-display font-bold text-lg text-fg">
              Chi tiết giao dịch
            </Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color="#2B211E" />
            </Pressable>
          </View>

          {tx.type === 'booking' && (
            <View className="gap-3">
              <Text className="font-body text-xs text-muted">
                MÃ LỊCH HẸN: {tx.data.id}
              </Text>
              <Text className="font-display font-semibold text-base text-fg">
                {tx.data.propertyTitle}
              </Text>
              <View className="gap-2 mt-2">
                <Text className="font-body text-sm text-fg">
                  Thời gian:{' '}
                  <Text className="font-semibold">{tx.data.visitAt}</Text>
                </Text>
                <Text className="font-body text-sm text-fg">
                  Hình thức:{' '}
                  <Text className="font-semibold">
                    {tx.data.method === 'onsite'
                      ? 'Xem trực tiếp tại căn hộ'
                      : 'Tư vấn video online'}
                  </Text>
                </Text>
                <Text className="font-body text-sm text-fg">
                  Tư vấn viên:{' '}
                  <Text className="font-semibold">{tx.data.consultant}</Text>
                </Text>
                <Text className="font-body text-sm text-fg">
                  Trạng thái:{' '}
                  <Text className="font-semibold">
                    {bookingStatusLabel(tx.data.status)}
                  </Text>
                </Text>
              </View>
              {onCancelBooking && isBookingCancellable(tx.data.status) ? (
                <Button
                  className="mt-2"
                  variant="danger"
                  loading={cancelling}
                  disabled={cancelling}
                  onPress={confirmCancel}
                >
                  Hủy lịch hẹn
                </Button>
              ) : null}
            </View>
          )}

          {tx.type === 'contract' && (
            <View className="gap-3">
              <Text className="font-body text-xs text-muted">
                SỐ HỢP ĐỒNG: {tx.data.code ?? tx.data.id}
              </Text>
              <Text className="font-display font-semibold text-base text-fg">
                {tx.data.propertyTitle}
              </Text>
              <View className="gap-2 mt-2">
                <Text className="font-body text-sm text-fg">
                  Giá thuê hàng tháng:{' '}
                  <Text className="font-semibold text-primary">
                    {formatCurrency(tx.data.monthlyRent ?? 0)}/tháng
                  </Text>
                </Text>
                <Text className="font-body text-sm text-fg">
                  Tiền cọc đảm bảo:{' '}
                  <Text className="font-semibold text-primary">
                    {formatCurrency(tx.data.deposit ?? 0)}
                  </Text>
                </Text>
                <Text className="font-body text-sm text-fg">
                  Trạng thái:{' '}
                  <Text
                    className={`font-semibold ${
                      tx.data.signedByTenant ? 'text-success' : 'text-warning'
                    }`}
                  >
                    {tx.data.signedByTenant ? 'Đã ký số' : 'Chờ khách hàng ký'}
                  </Text>
                </Text>
                <Text className="font-body text-sm text-fg">
                  Blockchain Ledger:{' '}
                  <Text className="font-mono text-xs text-primary">
                    {shortenHash(tx.data.blockchainAddress ?? '')}
                  </Text>
                </Text>
              </View>
              {/^[0-9a-f]{24}$/i.test(tx.data.id) ? (
                <ScrollView className="max-h-72" showsVerticalScrollIndicator>
                  <MobileContractTrustPanel
                    contractId={tx.data.id}
                    signerRole="tenant"
                  />
                </ScrollView>
              ) : null}
            </View>
          )}

          {tx.type === 'payment' && (
            <View className="gap-3">
              <Text className="font-body text-xs text-muted">
                MÃ HÓA ĐƠN: {tx.data.id}
              </Text>
              <Text className="font-display font-semibold text-base text-fg">
                {tx.data.title}
              </Text>
              <View className="gap-2 mt-2">
                <Text className="font-body text-sm text-fg">
                  Số tiền thanh toán:{' '}
                  <Text className="font-bold text-primary">
                    {formatCurrency(tx.data.amount ?? 0)}
                  </Text>
                </Text>
                <Text className="font-body text-sm text-fg">
                  Hạn thanh toán:{' '}
                  <Text className="font-semibold">{tx.data.dueDate}</Text>
                </Text>
                <Text className="font-body text-sm text-fg">
                  Trạng thái:{' '}
                  <Text
                    className={`font-semibold ${
                      tx.data.status === 'paid' ? 'text-success' : 'text-danger'
                    }`}
                  >
                    {tx.data.status === 'paid'
                      ? 'Đã thanh toán'
                      : 'Chưa thanh toán'}
                  </Text>
                </Text>
                {tx.data.method && (
                  <Text className="font-body text-sm text-fg">
                    Phương thức:{' '}
                    <Text className="font-semibold">{tx.data.method}</Text>
                  </Text>
                )}
                {tx.data.transactionHash && (
                  <Text className="font-body text-sm text-fg">
                    Blockchain Tx:{' '}
                    <Text className="font-mono text-xs text-primary">
                      {shortenHash(tx.data.transactionHash)}
                    </Text>
                  </Text>
                )}
              </View>
            </View>
          )}

          <Button className="mt-4" variant="secondary" onPress={onClose}>
            Đóng
          </Button>
        </View>
      </View>
    </Modal>
  )
}

interface ContractSignModalProps {
  visible: boolean
  onClose: () => void
  onSign: () => void
}

export function ContractSignModal({
  visible,
  onClose,
  onSign,
}: ContractSignModalProps): React.ReactElement {
  const [acceptedTerms, setAcceptedTerms] = useState(false)

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <View className="bg-surface rounded-t-[32px] p-6 gap-6 max-h-[85%]">
          <View className="flex-row items-center justify-between border-b border-border pb-4">
            <Text className="font-display font-bold text-lg text-fg">
              Ký số Hợp đồng Thuê nhà
            </Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color="#2B211E" />
            </Pressable>
          </View>

          <ScrollView className="max-h-60 border border-border bg-surface-muted rounded-xl p-4 gap-3">
            <Text className="font-display font-bold text-sm text-fg">
              ĐIỀU KHOẢN HỢP ĐỒNG THUÊ CĂN HỘ
            </Text>
            <Text className="font-body text-xs text-muted leading-5 mt-2">
              1. Bên cho thuê cam kết căn hộ bàn giao đúng hiện trạng và hình
              ảnh được xác thực trên nền tảng TH PropTech.
            </Text>
            <Text className="font-body text-xs text-muted leading-5 mt-1">
              2. Bên thuê có trách nhiệm thanh toán tiền nhà hàng tháng đúng hạn
              trước ngày 5 mỗi tháng.
            </Text>
            <Text className="font-body text-xs text-muted leading-5 mt-1">
              3. Biên nhận cọc và mã hợp đồng điện tử được mã hóa bất biến trên
              chuỗi khối Blockchain của hệ thống làm bằng chứng pháp lý bảo vệ
              quyền lợi hai bên.
            </Text>
          </ScrollView>

          <Pressable
            onPress={() => setAcceptedTerms(prev => !prev)}
            className="flex-row items-center gap-3"
          >
            <View
              className={`h-6 w-6 rounded-md border items-center justify-center ${
                acceptedTerms ? 'bg-primary border-primary' : 'border-border'
              }`}
            >
              {acceptedTerms && (
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              )}
            </View>
            <Text className="flex-1 font-body text-xs text-fg leading-5">
              Tôi đã đọc và hoàn toàn đồng ý với tất cả điều khoản hợp đồng thuê
              căn hộ Vinhomes Central Park.
            </Text>
          </Pressable>

          <View className="flex-row gap-3">
            <Button className="flex-1" variant="secondary" onPress={onClose}>
              Hủy bỏ
            </Button>
            <Button
              className="flex-1"
              onPress={() => {
                if (!acceptedTerms) {
                  alert('Vui lòng đồng ý với các điều khoản hợp đồng.')
                  return
                }
                onSign()
              }}
            >
              Xác nhận Ký
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  )
}
