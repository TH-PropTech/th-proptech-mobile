import { useEffect, useState } from 'react'
import { Alert, ScrollView, Text, View, Pressable, Modal } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { ProgressBar } from '@/shared/ui/progress-bar'
import { JourneyRail } from '@/features/journey/journey-rail'
import { TransactionCard } from '@/features/journey/transaction-card'
import { Button } from '@/shared/ui/button'
import { getJourneyProgress, getNextJourneyStep } from '@/domain/journey'
import { mobileRepository } from '@/data/repository'
import { formatCurrency, shortenHash } from '@/shared/lib/format'
import type { JourneyStep, Booking, Contract, Payment, BlockchainRecord } from '@/domain/types'

type ActiveTab = 'progress' | 'transactions' | 'blockchain'

export function JourneyScreen(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<ActiveTab>('progress')
  
  // Data states
  const [steps, setSteps] = useState<JourneyStep[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [records, setRecords] = useState<BlockchainRecord[]>([])

  // Modal detail states
  const [selectedTx, setSelectedTx] = useState<{
    type: 'booking' | 'contract' | 'payment'
    data: any
  } | null>(null)

  // Contract signing modal
  const [showSignModal, setShowSignModal] = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)

  useEffect(() => {
    void mobileRepository.getJourney().then((data) => {
      setSteps(data.steps)
      setBookings(data.bookings)
      setContracts(data.contracts)
      setPayments(data.payments)
      setRecords(data.blockchainRecords)
    })
  }, [])

  const progress = getJourneyProgress(steps)
  const nextStep = getNextJourneyStep(steps)

  const handlePayDeposit = (): void => {
    // 1. Update deposit step to completed, contract step to current
    const updatedSteps = steps.map((s) => {
      if (s.id === 'deposit') {
        return { ...s, status: 'completed' as const, proofHash: '0x2d9a3b8e4f1a4e12', description: 'Đặt cọc đã được ghi nhận trên blockchain.' }
      }
      if (s.id === 'contract') {
        return { ...s, status: 'current' as const }
      }
      return s
    })
    setSteps(updatedSteps)

    // 2. Update payment status to paid
    const updatedPayments = payments.map((p) => {
      if (p.id === 'PAY-DEP-0048') {
        return { ...p, status: 'paid' as const, method: 'Chuyển khoản ngân hàng', transactionHash: '0x2d9a3b8e4f1a4e12' }
      }
      return p
    })
    setPayments(updatedPayments)

    // 3. Add to blockchain records
    const newRecord: BlockchainRecord = {
      id: `LOG-${Date.now()}`,
      event: 'DEPOSIT_CONFIRMED',
      timestamp: 'Vừa xong',
      hash: '0x2d9a3b8e4f1a4e1272c41e8aa2206b7d',
      status: 'verified',
    }
    setRecords([newRecord, ...records])

    Alert.alert('Thành công', 'Đặt cọc giữ chỗ 18.000.000đ thành công và đã được hash lên Blockchain!')
  }

  const handleSignContract = (): void => {
    if (!acceptedTerms) {
      Alert.alert('Lưu ý', 'Vui lòng đọc và tích chọn đồng ý với các điều khoản hợp đồng.')
      return
    }

    // 1. Update contract step to completed, payment step to current
    const updatedSteps = steps.map((s) => {
      if (s.id === 'contract') {
        return { ...s, status: 'completed' as const, proofHash: '0x8f319a9213cd9901', description: 'Hợp đồng được ký bởi 2 bên và băm bảo mật.' }
      }
      if (s.id === 'payment') {
        return { ...s, status: 'current' as const }
      }
      return s
    })
    setSteps(updatedSteps)

    // 2. Update contract to active
    const updatedContracts = contracts.map((c) => {
      if (c.id === 'CTR-2026-0048') {
        return { ...c, status: 'active' as const, signedByTenant: true }
      }
      return c
    })
    setContracts(updatedContracts)

    // 3. Add to blockchain records
    const newRecord: BlockchainRecord = {
      id: `LOG-${Date.now()}`,
      event: 'CONTRACT_SIGNED',
      timestamp: 'Vừa xong',
      hash: '0x8f319a9213cd990112d430a0be1c99f1',
      status: 'verified',
    }
    setRecords([newRecord, ...records])

    setShowSignModal(false)
    Alert.alert('Thành công', 'Ký hợp đồng thuê nhà thành công. Mã hash lưu trữ đã được xác thực!')
  }

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5">
        <AppHeader title="Hồ sơ thuê" />
      </View>

      {/* Segmented Control Header */}
      <View className="bg-surface border-b border-border px-5 py-3">
        <View className="flex-row bg-surface-muted rounded-xl p-1 border border-border">
          {(['progress', 'transactions', 'blockchain'] as ActiveTab[]).map((tab) => (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(tab)}
              className={`flex-1 py-2 rounded-lg items-center ${
                activeTab === tab ? 'bg-surface shadow-sm' : 'bg-transparent'
              }`}
            >
              <Text
                className={`font-semibold text-xs ${
                  activeTab === tab ? 'text-primary' : 'text-muted'
                }`}
              >
                {tab === 'progress'
                  ? 'Tiến trình'
                  : tab === 'transactions'
                    ? 'Giao dịch'
                    : 'Blockchain'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 40 }}
        className="flex-1 bg-transparent"
      >
        {activeTab === 'progress' ? (
          <View className="gap-6">
            {/* Progress Summary Card */}
            <View className="bg-surface border border-border rounded-2xl p-5 gap-4">
              <View className="flex-row items-center justify-between">
                <Text className="font-display font-bold text-fg text-base">Hành trình thuê nhà</Text>
                <Text className="font-body text-xs text-muted">Vinhomes Central Park</Text>
              </View>
              <ProgressBar value={progress} label="Tiến độ hoàn thành" />
              {nextStep ? (
                <Text className="font-body text-xs text-muted leading-5">
                  Bước tiếp theo:{' '}
                  <Text className="font-semibold text-primary">{nextStep.label}</Text> -{' '}
                  {nextStep.description}
                </Text>
              ) : null}
            </View>

            {/* Action Card based on state */}
            {steps.find((s) => s.id === 'deposit')?.status === 'current' ? (
              <View className="bg-[#FFF8E1] border border-[#FFE082] rounded-2xl p-5 gap-3">
                <Text className="font-display font-bold text-[#F57F17] text-sm">Yêu cầu thanh toán cọc</Text>
                <Text className="font-body text-xs text-[#7F5F00] leading-5">
                  Vui lòng chuyển khoản tiền đặt cọc giữ chỗ để xác nhận thuê căn hộ và mở khóa ký kết hợp đồng.
                </Text>
                <View className="flex-row items-center justify-between border-t border-[#FFE082]/60 pt-3 mt-1">
                  <Text className="font-bold text-base text-[#F57F17]">18.000.000 đ</Text>
                  <Button onPress={handlePayDeposit}>Thanh toán Demo</Button>
                </View>
              </View>
            ) : null}

            {steps.find((s) => s.id === 'contract')?.status === 'current' ? (
              <View className="bg-[#E3F2FD] border border-[#BBDEFB] rounded-2xl p-5 gap-3">
                <Text className="font-display font-bold text-[#0D47A1] text-sm">Hợp đồng thuê đang chờ ký</Text>
                <Text className="font-body text-xs text-[#0D47A1] leading-5">
                  Đặt cọc đã được ghi nhận trên Blockchain. Vui lòng kiểm tra và ký số hợp đồng điện tử.
                </Text>
                <Button className="mt-2" onPress={() => setShowSignModal(true)}>
                  Đọc và Ký hợp đồng
                </Button>
              </View>
            ) : null}

            {/* Steps Timeline Rail */}
            <View className="bg-surface border border-border rounded-2xl p-6">
              <JourneyRail steps={steps} />
            </View>
          </View>
        ) : null}

        {activeTab === 'transactions' ? (
          <View className="gap-4">
            <Text className="font-display font-bold text-base text-fg">Lịch hẹn xem phòng</Text>
            {bookings.map((bk) => (
              <TransactionCard
                key={bk.id}
                icon="calendar"
                title={bk.propertyTitle}
                subtitle={`Lịch hẹn: ${bk.visitAt}`}
                status={bk.status === 'confirmed' ? 'Đã xác nhận' : 'Chờ duyệt'}
                onPress={() => setSelectedTx({ type: 'booking', data: bk })}
              />
            ))}

            <Text className="font-display font-bold text-base text-fg mt-4">Hợp đồng thuê</Text>
            {contracts.map((ct) => (
              <TransactionCard
                key={ct.id}
                icon="document-text"
                title={`Hợp đồng: ${ct.id}`}
                subtitle={`Thời hạn: ${ct.startDate} - ${ct.endDate}`}
                status={ct.status === 'active' ? 'Đang hiệu lực' : 'Chờ ký'}
                onPress={() => setSelectedTx({ type: 'contract', data: ct })}
              />
            ))}

            <Text className="font-display font-bold text-base text-fg mt-4">Hóa đơn thanh toán</Text>
            {payments.map((pm) => (
              <TransactionCard
                key={pm.id}
                icon="wallet"
                title={pm.title}
                subtitle={`Hạn thanh toán: ${pm.dueDate}`}
                status={pm.status === 'paid' ? 'Đã thanh toán' : pm.status === 'due' ? 'Chưa thanh toán' : 'Đang xử lý'}
                onPress={() => setSelectedTx({ type: 'payment', data: pm })}
              />
            ))}
          </View>
        ) : null}

        {activeTab === 'blockchain' ? (
          <View className="gap-4">
            <View className="bg-surface border border-border rounded-2xl p-5 gap-3">
              <View className="flex-row items-center gap-2">
                <Ionicons name="link" size={18} color="#C65A3A" />
                <Text className="font-display font-bold text-fg text-sm">Mã băm giao dịch</Text>
              </View>
              <Text className="font-body text-xs text-muted leading-5">
                Các mốc quan trọng được mã hóa và ghi chép bất biến trên Blockchain của hệ thống, giúp dễ dàng đối chứng và ngăn ngừa gian lận.
              </Text>
            </View>

            {records.map((log) => (
              <View key={log.id} className="bg-surface border border-border rounded-xl p-4 gap-2">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <View className="h-2 w-2 rounded-full bg-success" />
                    <Text className="font-bold text-xs text-fg uppercase">{log.event}</Text>
                  </View>
                  <Text className="font-body text-[10px] text-muted">{log.timestamp}</Text>
                </View>
                <View className="flex-row justify-between items-center border-t border-border/60 pt-2.5 mt-1">
                  <Text className="font-body text-xs text-muted">Hash:</Text>
                  <Text className="font-mono text-xs text-primary">{shortenHash(log.hash)}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      {/* Transaction Details Modal */}
      <Modal
        visible={selectedTx !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedTx(null)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-surface rounded-t-[32px] p-6 gap-6 max-h-[80%]">
            <View className="flex-row items-center justify-between border-b border-border pb-4">
              <Text className="font-display font-bold text-lg text-fg">Chi tiết giao dịch</Text>
              <Pressable onPress={() => setSelectedTx(null)}>
                <Ionicons name="close" size={24} color="#2B211E" />
              </Pressable>
            </View>

            {selectedTx?.type === 'booking' && (
              <View className="gap-3">
                <Text className="font-body text-xs text-muted">MÃ LỊCH HẸN: {selectedTx.data.id}</Text>
                <Text className="font-display font-semibold text-base text-fg">{selectedTx.data.propertyTitle}</Text>
                <View className="gap-2 mt-2">
                  <Text className="font-body text-sm text-fg">Thời gian: <Text className="font-semibold">{selectedTx.data.visitAt}</Text></Text>
                  <Text className="font-body text-sm text-fg">Hình thức: <Text className="font-semibold">{selectedTx.data.method === 'onsite' ? 'Xem trực tiếp tại căn hộ' : 'Tư vấn video online'}</Text></Text>
                  <Text className="font-body text-sm text-fg">Tư vấn viên: <Text className="font-semibold">{selectedTx.data.consultant}</Text></Text>
                </View>
              </View>
            )}

            {selectedTx?.type === 'contract' && (
              <View className="gap-3">
                <Text className="font-body text-xs text-muted">SỐ HỢP ĐỒNG: {selectedTx.data.id}</Text>
                <Text className="font-display font-semibold text-base text-fg">{selectedTx.data.propertyTitle}</Text>
                <View className="gap-2 mt-2">
                  <Text className="font-body text-sm text-fg">Bên cho thuê: <Text className="font-semibold">{selectedTx.data.landlord}</Text></Text>
                  <Text className="font-body text-sm text-fg">Thời gian thuê: <Text className="font-semibold">{selectedTx.data.startDate} đến {selectedTx.data.endDate}</Text></Text>
                  <Text className="font-body text-sm text-fg">Giá thuê hàng tháng: <Text className="font-semibold text-primary">{formatCurrency(selectedTx.data.monthlyRent)}/tháng</Text></Text>
                  <Text className="font-body text-sm text-fg">Tiền cọc đảm bảo: <Text className="font-semibold text-primary">{formatCurrency(selectedTx.data.deposit)}</Text></Text>
                  <Text className="font-body text-sm text-fg">Trạng thái: <Text className={`font-semibold ${selectedTx.data.signedByTenant ? 'text-success' : 'text-warning'}`}>{selectedTx.data.signedByTenant ? 'Đã ký số' : 'Chờ khách hàng ký'}</Text></Text>
                  <Text className="font-body text-sm text-fg">Blockchain Ledger: <Text className="font-mono text-xs text-primary">{shortenHash(selectedTx.data.blockchainAddress)}</Text></Text>
                </View>
              </View>
            )}

            {selectedTx?.type === 'payment' && (
              <View className="gap-3">
                <Text className="font-body text-xs text-muted">MÃ HÓA ĐƠN: {selectedTx.data.id}</Text>
                <Text className="font-display font-semibold text-base text-fg">{selectedTx.data.title}</Text>
                <View className="gap-2 mt-2">
                  <Text className="font-body text-sm text-fg">Số tiền thanh toán: <Text className="font-bold text-primary">{formatCurrency(selectedTx.data.amount)}</Text></Text>
                  <Text className="font-body text-sm text-fg">Hạn thanh toán: <Text className="font-semibold">{selectedTx.data.dueDate}</Text></Text>
                  <Text className="font-body text-sm text-fg">Trạng thái: <Text className={`font-semibold ${selectedTx.data.status === 'paid' ? 'text-success' : 'text-danger'}`}>{selectedTx.data.status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}</Text></Text>
                  {selectedTx.data.method && <Text className="font-body text-sm text-fg">Phương thức: <Text className="font-semibold">{selectedTx.data.method}</Text></Text>}
                  {selectedTx.data.transactionHash && (
                    <Text className="font-body text-sm text-fg">Blockchain Tx: <Text className="font-mono text-xs text-primary">{shortenHash(selectedTx.data.transactionHash)}</Text></Text>
                  )}
                </View>
              </View>
            )}
            
            <Button className="mt-4" variant="secondary" onPress={() => setSelectedTx(null)}>Đóng</Button>
          </View>
        </View>
      </Modal>

      {/* Contract Sign Modal */}
      <Modal
        visible={showSignModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSignModal(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-surface rounded-t-[32px] p-6 gap-6 max-h-[85%]">
            <View className="flex-row items-center justify-between border-b border-border pb-4">
              <Text className="font-display font-bold text-lg text-fg">Ký số Hợp đồng Thuê nhà</Text>
              <Pressable onPress={() => setShowSignModal(false)}>
                <Ionicons name="close" size={24} color="#2B211E" />
              </Pressable>
            </View>

            <ScrollView className="max-h-60 border border-border bg-surface-muted rounded-xl p-4 gap-3">
              <Text className="font-display font-bold text-sm text-fg">ĐIỀU KHOẢN HỢP ĐỒNG THUÊ CĂN HỘ</Text>
              <Text className="font-body text-xs text-muted leading-5 mt-2">
                1. Bên cho thuê cam kết căn hộ bàn giao đúng hiện trạng và hình ảnh được xác thực trên nền tảng TH PropTech.
              </Text>
              <Text className="font-body text-xs text-muted leading-5 mt-1">
                2. Bên thuê có trách nhiệm thanh toán tiền nhà hàng tháng đúng hạn trước ngày 5 mỗi tháng.
              </Text>
              <Text className="font-body text-xs text-muted leading-5 mt-1">
                3. Biên nhận cọc và mã hợp đồng điện tử được mã hóa bất biến trên chuỗi khối Blockchain của hệ thống làm bằng chứng pháp lý bảo vệ quyền lợi hai bên.
              </Text>
            </ScrollView>

            <Pressable
              onPress={() => setAcceptedTerms((prev) => !prev)}
              className="flex-row items-center gap-3"
            >
              <View className={`h-6 w-6 rounded-md border items-center justify-center ${
                acceptedTerms ? 'bg-primary border-primary' : 'border-border'
              }`}>
                {acceptedTerms && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
              </View>
              <Text className="flex-1 font-body text-xs text-fg leading-5">
                Tôi đã đọc và hoàn toàn đồng ý với tất cả điều khoản hợp đồng thuê căn hộ Vinhomes Central Park.
              </Text>
            </Pressable>

            <View className="flex-row gap-3">
              <Button className="flex-1" variant="secondary" onPress={() => setShowSignModal(false)}>Hủy bỏ</Button>
              <Button className="flex-1" onPress={handleSignContract}>Xác nhận Ký</Button>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  )
}
