import { useEffect, useState } from 'react'
import {
  Alert,
  ScrollView,
  Text,
  View,
  Pressable,
  TextInput,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { ProgressBar } from '@/shared/ui/progress-bar'
import { JourneyRail } from '@/features/journey/journey-rail'
import { TransactionCard } from '@/features/journey/transaction-card'
import { Button } from '@/shared/ui/button'
import { getJourneyProgress, getNextJourneyStep } from '@/domain/journey'
import { mobileRepository } from '@/data/repository'
import { shortenHash } from '@/shared/lib/format'
import {
  TransactionDetailsModal,
  ContractSignModal,
  type TxData,
} from '@/features/journey/journey-modals'
import type {
  JourneyStep,
  Booking,
  Contract,
  Payment,
  BlockchainRecord,
} from '@/domain/types'

type ActiveTab = 'progress' | 'transactions' | 'blockchain'

export function JourneyScreen(): React.ReactElement {
  const [roleTab, setRoleTab] = useState<'tenant' | 'landlord'>('tenant')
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
    data: TxData
  } | null>(null)

  // Contract signing modal
  const [showSignModal, setShowSignModal] = useState(false)

  // Handover & Termination States
  const [handoverChecklist, setHandoverChecklist] = useState({
    livingRoom: 'Tốt',
    bedroom: 'Tốt',
    kitchen: 'Tốt',
    bathroom: 'Tốt',
  })
  const [signature, setSignature] = useState('')
  const [refundDone, setRefundDone] = useState(false)

  useEffect(() => {
    setRefundDone(false)
    setSignature('')
    setHandoverChecklist({
      livingRoom: 'Tốt',
      bedroom: 'Tốt',
      kitchen: 'Tốt',
      bathroom: 'Tốt',
    })

    if (roleTab === 'tenant') {
      void mobileRepository.getJourney().then(data => {
        const enhancedSteps: JourneyStep[] = [
          ...data.steps,
          {
            id: 'handover',
            label: 'Bàn giao số',
            status: 'upcoming',
            description: 'Kiểm tra hiện trạng thiết bị và ký số nhận phòng.',
          },
          {
            id: 'termination',
            label: 'Thanh lý hoàn cọc',
            status: 'upcoming',
            description: 'Yêu cầu thanh lý và hoàn trả tiền đặt cọc từ Escrow.',
          },
        ]
        setSteps(enhancedSteps)
        setBookings(data.bookings)
        setContracts(data.contracts)
        setPayments(data.payments)
        setRecords(data.blockchainRecords)
      })
    } else {
      void mobileRepository.getLandlordJourney().then(data => {
        const enhancedSteps: JourneyStep[] = [
          ...data.steps,
          {
            id: 'handover',
            label: 'Bàn giao số',
            status: 'upcoming',
            description: 'Xác nhận hiện trạng thiết bị bàn giao cho khách.',
          },
          {
            id: 'termination',
            label: 'Thanh lý giải tỏa',
            status: 'upcoming',
            description: 'Duyệt thanh lý và hoàn trả tiền cọc ký quỹ.',
          },
        ]
        setSteps(enhancedSteps)
        setBookings(data.bookings)
        setContracts(data.contracts)
        setPayments(data.payments)
        setRecords(data.blockchainRecords)
      })
    }
  }, [roleTab])

  const progress = getJourneyProgress(steps)
  const nextStep = getNextJourneyStep(steps)

  // Tenant Actions
  const handlePayDeposit = (): void => {
    const updatedSteps = steps.map(s => {
      if (s.id === 'deposit') {
        return {
          ...s,
          status: 'completed' as const,
          proofHash: '0x2d9a3b8e4f1a4e12',
          description: 'Đặt cọc đã được ghi nhận trên blockchain.',
        }
      }
      if (s.id === 'contract') {
        return { ...s, status: 'current' as const }
      }
      return s
    })
    setSteps(updatedSteps)

    const updatedPayments = payments.map(p => {
      if (p.id === 'PAY-DEP-0048') {
        return {
          ...p,
          status: 'paid' as const,
          method: 'Chuyển khoản ngân hàng',
          transactionHash: '0x2d9a3b8e4f1a4e12',
        }
      }
      return p
    })
    setPayments(updatedPayments)

    const newRecord: BlockchainRecord = {
      id: `LOG-${Date.now()}`,
      event: 'DEPOSIT_CONFIRMED',
      timestamp: 'Vừa xong',
      hash: '0x2d9a3b8e4f1a4e1272c41e8aa2206b7d',
      status: 'verified',
    }
    setRecords([newRecord, ...records])

    Alert.alert(
      'Thành công',
      'Đặt cọc giữ chỗ 18.000.000đ thành công và đã được hash lên Blockchain!'
    )
  }

  const handleSignContract = (): void => {
    const updatedSteps = steps.map(s => {
      if (s.id === 'contract') {
        return {
          ...s,
          status: 'completed' as const,
          proofHash: '0x8f319a9213cd9901',
          description: 'Hợp đồng được ký bởi 2 bên và băm bảo mật.',
        }
      }
      if (s.id === 'payment') {
        return { ...s, status: 'current' as const }
      }
      return s
    })
    setSteps(updatedSteps)

    const updatedContracts = contracts.map(c => {
      if (c.id === 'CTR-2026-0048') {
        return { ...c, status: 'active' as const, signedByTenant: true }
      }
      return c
    })
    setContracts(updatedContracts)

    const newRecord: BlockchainRecord = {
      id: `LOG-${Date.now()}`,
      event: 'CONTRACT_SIGNED',
      timestamp: 'Vừa xong',
      hash: '0x8f319a9213cd990112d430a0be1c99f1',
      status: 'verified',
    }
    setRecords([newRecord, ...records])

    setShowSignModal(false)
    Alert.alert(
      'Thành công',
      'Ký hợp đồng thuê nhà thành công. Mã hash lưu trữ đã được xác thực!'
    )
  }

  const handlePayFirstRent = (): void => {
    const updatedSteps = steps.map(s => {
      if (s.id === 'payment') {
        return {
          ...s,
          status: 'completed' as const,
          proofHash: '0x3f1a2b9c3d4e5f6g',
          description: 'Tiền thuê tháng đầu tiên đã được ghi nhận.',
        }
      }
      if (s.id === 'handover') {
        return { ...s, status: 'current' as const }
      }
      return s
    })
    setSteps(updatedSteps)

    const newRecord: BlockchainRecord = {
      id: `LOG-${Date.now()}`,
      event: 'RENT_PAID',
      timestamp: 'Vừa xong',
      hash: '0x3f1a2b9c3d4e5f6g7h8i9j0k1l2m3n4o',
      status: 'verified',
    }
    setRecords([newRecord, ...records])
    Alert.alert('Thành công', 'Thanh toán tiền nhà tháng đầu tiên thành công!')
  }

  const handleConfirmHandover = (): void => {
    if (!signature.trim()) {
      Alert.alert('Lưu ý', 'Vui lòng nhập họ tên làm chữ ký xác nhận bàn giao.')
      return
    }

    const updatedSteps = steps.map(s => {
      if (s.id === 'handover') {
        return {
          ...s,
          status: 'completed' as const,
          proofHash: '0x4f5g6h7i8j9k0l1m',
          description: 'Biên bản bàn giao đã ký số bởi khách thuê.',
        }
      }
      if (s.id === 'termination') {
        return { ...s, status: 'current' as const }
      }
      return s
    })
    setSteps(updatedSteps)

    const newRecord: BlockchainRecord = {
      id: `LOG-${Date.now()}`,
      event: 'HANDOVER_VERIFIED',
      timestamp: 'Vừa xong',
      hash: '0x4f5g6h7i8j9k0l1m2n3o4p5q6r7s8t9u',
      status: 'verified',
    }
    setRecords([newRecord, ...records])
    Alert.alert(
      'Thành công',
      'Ký xác nhận biên bản bàn giao căn hộ thành công!'
    )
  }

  const handleWithdrawEscrow = (): void => {
    setRefundDone(true)

    const updatedSteps = steps.map(s => {
      if (s.id === 'termination') {
        return {
          ...s,
          status: 'completed' as const,
          proofHash: '0x5q6r7s8t9u0v1w2x',
          description: 'Thanh lý hoàn tất và hoàn tiền từ Escrow.',
        }
      }
      return s
    })
    setSteps(updatedSteps)

    const newRecord: BlockchainRecord = {
      id: `LOG-${Date.now()}`,
      event: 'ESCROW_REFUNDED',
      timestamp: 'Vừa xong',
      hash: '0x5q6r7s8t9u0v1w2x3y4z5a6b7c8d9e0f',
      status: 'verified',
    }
    setRecords([newRecord, ...records])
    Alert.alert(
      'Thành công',
      'Giao dịch giải tỏa Escrow thành công! 35.500.000đ đã được chuyển về ví của bạn.'
    )
  }

  // Landlord Actions
  const handleApproveBooking = (): void => {
    const updatedSteps = steps.map(s => {
      if (s.id === 'booking') {
        return {
          ...s,
          status: 'completed' as const,
          proofHash: '0xabc123bookinghash',
          description: 'Lịch hẹn xem nhà đã được chủ nhà duyệt.',
        }
      }
      if (s.id === 'deposit') {
        return { ...s, status: 'current' as const }
      }
      return s
    })
    setSteps(updatedSteps)

    const updatedBookings = bookings.map(b => {
      if (b.id === 'BK-LAND-2026') {
        return { ...b, status: 'confirmed' as const }
      }
      return b
    })
    setBookings(updatedBookings)

    const newRecord: BlockchainRecord = {
      id: `LOG-LAND-${Date.now()}`,
      event: 'BOOKING_APPROVED_BY_LANDLORD',
      timestamp: 'Vừa xong',
      hash: '0xabc123bookinghash72c41e8aa2206b7d',
      status: 'verified',
    }
    setRecords([newRecord, ...records])

    Alert.alert(
      'Thành công',
      'Phê duyệt lịch xem phòng của khách thuê thành công!'
    )
  }

  const handleConfirmLandlordDeposit = (): void => {
    const updatedSteps = steps.map(s => {
      if (s.id === 'deposit') {
        return {
          ...s,
          status: 'completed' as const,
          proofHash: '0x2d9a3b8e4f1a4e12',
          description:
            'Khoản cọc giữ chỗ đã được khóa vào Smart Contract Escrow.',
        }
      }
      if (s.id === 'contract') {
        return { ...s, status: 'current' as const }
      }
      return s
    })
    setSteps(updatedSteps)

    const updatedPayments = payments.map(p => {
      if (p.id === 'PAY-LAND-DEP') {
        return {
          ...p,
          status: 'paid' as const,
          method: 'Smart Contract Escrow',
          transactionHash: '0x2d9a3b8e4f1a4e12',
        }
      }
      return p
    })
    setPayments(updatedPayments)

    const newRecord: BlockchainRecord = {
      id: `LOG-LAND-${Date.now()}`,
      event: 'DEPOSIT_LOCKED_IN_ESCROW',
      timestamp: 'Vừa xong',
      hash: '0x2d9a3b8e4f1a4e1272c41e8aa2206b7d',
      status: 'verified',
    }
    setRecords([newRecord, ...records])

    Alert.alert(
      'Thành công',
      'Đã xác nhận nhận cọc ký quỹ 18.000.000đ từ khách thuê!'
    )
  }

  const handleSignLandlordContract = (): void => {
    const updatedSteps = steps.map(s => {
      if (s.id === 'contract') {
        return {
          ...s,
          status: 'completed' as const,
          proofHash: '0x8f319a9213cd9901',
          description: 'Chủ nhà đã ký số hợp đồng thuê nhà.',
        }
      }
      if (s.id === 'payment') {
        return { ...s, status: 'current' as const }
      }
      return s
    })
    setSteps(updatedSteps)

    const updatedContracts = contracts.map(c => {
      if (c.id === 'CTR-LAND-0048') {
        return { ...c, status: 'active' as const, signedByTenant: true }
      }
      return c
    })
    setContracts(updatedContracts)

    const newRecord: BlockchainRecord = {
      id: `LOG-LAND-${Date.now()}`,
      event: 'CONTRACT_SIGNED_BY_LANDLORD',
      timestamp: 'Vừa xong',
      hash: '0x8f319a9213cd990112d430a0be1c99f1',
      status: 'verified',
    }
    setRecords([newRecord, ...records])

    setShowSignModal(false)
    Alert.alert('Thành công', 'Chủ nhà ký số hợp đồng thuê thành công!')
  }

  const handleConfirmLandlordHandover = (): void => {
    if (!signature.trim()) {
      Alert.alert('Lưu ý', 'Vui lòng nhập họ tên để ký xác nhận bàn giao.')
      return
    }

    const updatedSteps = steps.map(s => {
      if (s.id === 'handover') {
        return {
          ...s,
          status: 'completed' as const,
          proofHash: '0x4f5g6h7i8j9k0l1m',
          description: 'Biên bản bàn giao đã ký số bởi chủ nhà.',
        }
      }
      if (s.id === 'termination') {
        return { ...s, status: 'current' as const }
      }
      return s
    })
    setSteps(updatedSteps)

    const newRecord: BlockchainRecord = {
      id: `LOG-LAND-${Date.now()}`,
      event: 'HANDOVER_VERIFIED_BY_LANDLORD',
      timestamp: 'Vừa xong',
      hash: '0x4f5g6h7i8j9k0l1m2n3o4p5q6r7s8t9u',
      status: 'verified',
    }
    setRecords([newRecord, ...records])
    Alert.alert('Thành công', 'Chủ nhà xác nhận bàn giao căn hộ thành công!')
  }

  const handleApproveEscrowRelease = (): void => {
    setRefundDone(true)

    const updatedSteps = steps.map(s => {
      if (s.id === 'termination') {
        return {
          ...s,
          status: 'completed' as const,
          proofHash: '0x5q6r7s8t9u0v1w2x',
          description: 'Thanh lý hoàn tất và giải tỏa Escrow.',
        }
      }
      return s
    })
    setSteps(updatedSteps)

    const newRecord: BlockchainRecord = {
      id: `LOG-LAND-${Date.now()}`,
      event: 'ESCROW_RELEASED_BY_LANDLORD',
      timestamp: 'Vừa xong',
      hash: '0x5q6r7s8t9u0v1w2x3y4z5a6b7c8d9e0f',
      status: 'verified',
    }
    setRecords([newRecord, ...records])
    Alert.alert(
      'Thành công',
      'Đã phê duyệt tất toán hợp đồng và giải tỏa cọc ký quỹ 35.500.000đ về ví khách thuê!'
    )
  }

  const toggleHandoverItem = (key: keyof typeof handoverChecklist): void => {
    setHandoverChecklist(prev => ({
      ...prev,
      [key]: prev[key] === 'Tốt' ? 'Có lỗi' : 'Tốt',
    }))
  }

  return (
    <Screen scroll={false} padded={false}>
      {/* Title & App Header */}
      <View className="px-5">
        <AppHeader title="Hồ sơ thuê" />
      </View>

      {/* Role Switcher - Option B Contextual Segmented Control */}
      <View className="px-5 pb-2 flex-row gap-3">
        <Pressable
          onPress={() => {
            setRoleTab('tenant')
            setActiveTab('progress')
          }}
          className={`flex-1 py-2.5 px-3 rounded-xl items-center flex-row justify-center gap-2 border ${
            roleTab === 'tenant'
              ? 'bg-primary-soft border-primary/40'
              : 'bg-surface border-border'
          }`}
        >
          <Ionicons
            name="home"
            size={15}
            color={roleTab === 'tenant' ? '#C65A3A' : '#A49389'}
          />
          <Text
            className={`font-semibold text-xs ${roleTab === 'tenant' ? 'text-primary' : 'text-muted'}`}
          >
            Tôi đi thuê
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setRoleTab('landlord')
            setActiveTab('progress')
          }}
          className={`flex-1 py-2.5 px-3 rounded-xl items-center flex-row justify-center gap-2 border ${
            roleTab === 'landlord'
              ? 'bg-accent-soft border-accent/40'
              : 'bg-surface border-border'
          }`}
        >
          <Ionicons
            name="business"
            size={15}
            color={roleTab === 'landlord' ? '#D4964B' : '#A49389'}
          />
          <Text
            className={`font-semibold text-xs ${roleTab === 'landlord' ? 'text-accent-DEFAULT' : 'text-muted'}`}
          >
            Tôi cho thuê
          </Text>
        </Pressable>
      </View>

      {/* Sub-tab Segmented Control Header */}
      <View className="bg-surface border-b border-border px-5 py-3">
        <View className="flex-row bg-surface-muted rounded-xl p-1 border border-border">
          {(['progress', 'transactions', 'blockchain'] as ActiveTab[]).map(
            tab => (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                className={`flex-1 py-2 rounded-lg items-center ${
                  activeTab === tab ? 'bg-surface shadow-sm' : 'bg-transparent'
                }`}
              >
                <Text
                  className={`font-semibold text-xs ${
                    activeTab === tab ? 'text-fg' : 'text-muted'
                  }`}
                >
                  {tab === 'progress'
                    ? 'Tiến trình'
                    : tab === 'transactions'
                      ? 'Giao dịch'
                      : 'Blockchain'}
                </Text>
              </Pressable>
            )
          )}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: 40,
        }}
        className="flex-1 bg-transparent"
      >
        {activeTab === 'progress' ? (
          <View className="gap-6">
            {/* Progress Summary Card */}
            <View className="bg-surface border border-border rounded-2xl p-5 gap-4">
              <View className="flex-row items-center justify-between">
                <Text className="font-display font-bold text-fg text-base">
                  {roleTab === 'tenant'
                    ? 'Hành trình thuê nhà'
                    : 'Tiến trình cho thuê'}
                </Text>
                <Text className="font-body text-xs text-muted">
                  Vinhomes Central Park
                </Text>
              </View>
              <ProgressBar value={progress} label="Tiến độ hoàn thành" />
              {nextStep ? (
                <Text className="font-body text-xs text-muted leading-5">
                  Bước tiếp theo:{' '}
                  <Text
                    className={`font-semibold ${roleTab === 'tenant' ? 'text-primary' : 'text-accent-DEFAULT'}`}
                  >
                    {nextStep.label}
                  </Text>{' '}
                  - {nextStep.description}
                </Text>
              ) : null}
            </View>

            {/* TENANT ACTION CARDS */}
            {roleTab === 'tenant' && (
              <>
                {steps.find(s => s.id === 'deposit')?.status === 'current' ? (
                  <View className="bg-warning-soft border border-warning/30 rounded-2xl p-5 gap-3">
                    <Text className="font-display font-bold text-warning text-sm">
                      Yêu cầu thanh toán cọc
                    </Text>
                    <Text className="font-body text-xs text-muted leading-5">
                      Vui lòng chuyển khoản tiền đặt cọc giữ chỗ để xác nhận
                      thuê căn hộ và mở khóa ký kết hợp đồng.
                    </Text>
                    <View className="flex-row items-center justify-between border-t border-warning/20 pt-3 mt-1">
                      <Text className="font-bold text-base text-warning">
                        18.000.000 đ
                      </Text>
                      <Button onPress={handlePayDeposit}>
                        Thanh toán Demo
                      </Button>
                    </View>
                  </View>
                ) : null}

                {steps.find(s => s.id === 'contract')?.status === 'current' ? (
                  <View className="bg-primary-soft border border-primary/20 rounded-2xl p-5 gap-3">
                    <Text className="font-display font-bold text-primary text-sm">
                      Hợp đồng thuê đang chờ ký
                    </Text>
                    <Text className="font-body text-xs text-muted leading-5">
                      Đặt cọc đã được ghi nhận trên Blockchain. Vui lòng kiểm
                      tra và ký số hợp đồng điện tử.
                    </Text>
                    <Button
                      className="mt-2"
                      onPress={() => setShowSignModal(true)}
                    >
                      Đọc và Ký hợp đồng
                    </Button>
                  </View>
                ) : null}

                {steps.find(s => s.id === 'payment')?.status === 'current' ? (
                  <View className="bg-warning-soft border border-warning/30 rounded-2xl p-5 gap-3">
                    <Text className="font-display font-bold text-warning text-sm">
                      Thanh toán tháng đầu tiên
                    </Text>
                    <Text className="font-body text-xs text-muted leading-5">
                      Vui lòng thanh toán hóa đơn thuê tháng đầu tiên
                      (18.000.000đ) để tiến hành nhận nhà và làm biên bản bàn
                      giao.
                    </Text>
                    <Button className="mt-2" onPress={handlePayFirstRent}>
                      Thanh toán ngay (Demo)
                    </Button>
                  </View>
                ) : null}

                {steps.find(s => s.id === 'handover')?.status === 'current' ? (
                  <View className="bg-white border border-border rounded-2xl p-5 gap-4">
                    <Text className="font-display font-bold text-fg text-sm">
                      Biên bản bàn giao căn hộ
                    </Text>
                    <Text className="font-body text-xs text-muted leading-5">
                      Vui lòng kiểm tra thực tế các khu vực trong căn hộ và xác
                      nhận tình trạng trước khi nhận bàn giao khóa.
                    </Text>

                    <View className="gap-2.5">
                      {Object.keys(handoverChecklist).map(key => (
                        <Pressable
                          key={key}
                          onPress={() =>
                            toggleHandoverItem(
                              key as keyof typeof handoverChecklist
                            )
                          }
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
                              className={`font-semibold text-xs ${handoverChecklist[key as keyof typeof handoverChecklist] === 'Tốt' ? 'text-success' : 'text-danger'}`}
                            >
                              {
                                handoverChecklist[
                                  key as keyof typeof handoverChecklist
                                ]
                              }
                            </Text>
                            <Ionicons
                              name="swap-horizontal"
                              size={14}
                              color="#A49389"
                            />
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

                    <Button
                      className="w-full mt-2"
                      onPress={handleConfirmHandover}
                    >
                      Xác nhận bàn giao & Nhận phòng
                    </Button>
                  </View>
                ) : null}

                {steps.find(s => s.id === 'termination')?.status ===
                'current' ? (
                  <View className="bg-white border border-border rounded-2xl p-5 gap-4">
                    <Text className="font-display font-bold text-fg text-sm">
                      Tất toán & Hoàn cọc từ Escrow
                    </Text>
                    <Text className="font-body text-xs text-muted leading-5">
                      Hợp đồng thuê nhà đã đến hạn thanh lý. Khoản đặt cọc ký
                      quỹ (Escrow) sẽ được hoàn trả tự động sau khi trừ các chi
                      phí hao mòn nếu có.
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
                        <Ionicons
                          name="checkmark-circle"
                          size={20}
                          color="#6B8E4E"
                        />
                        <Text className="font-semibold text-xs text-success">
                          Đã hoàn tiền thành công về ví của bạn
                        </Text>
                        <Text className="font-mono text-[9px] text-muted">
                          {shortenHash('0x3f1a2c9b8d74e10b283d97ef8b89d81')}
                        </Text>
                      </View>
                    ) : (
                      <Button
                        className="w-full mt-2"
                        onPress={handleWithdrawEscrow}
                      >
                        Yêu cầu rút cọc từ Smart Contract
                      </Button>
                    )}
                  </View>
                ) : null}
              </>
            )}

            {/* LANDLORD ACTION CARDS */}
            {roleTab === 'landlord' && (
              <>
                {steps.find(s => s.id === 'booking')?.status === 'current' ? (
                  <View className="bg-accent-soft border border-accent/30 rounded-2xl p-5 gap-3">
                    <Text className="font-display font-bold text-accent-DEFAULT text-sm">
                      Duyệt yêu cầu lịch xem căn hộ
                    </Text>
                    <Text className="font-body text-xs text-muted leading-5">
                      Khách thuê đang chờ bạn duyệt yêu cầu đặt lịch hẹn xem căn
                      hộ lúc 14:00 ngày 15/06/2026.
                    </Text>
                    <View className="flex-row gap-3.5 mt-2">
                      <Button
                        className="flex-1"
                        variant="secondary"
                        onPress={() =>
                          Alert.alert('Thông báo', 'Đã từ chối lịch hẹn')
                        }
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
                ) : null}

                {steps.find(s => s.id === 'deposit')?.status === 'current' ? (
                  <View className="bg-warning-soft border border-warning/30 rounded-2xl p-5 gap-3">
                    <Text className="font-display font-bold text-warning text-sm">
                      Chờ nhận tiền đặt cọc
                    </Text>
                    <Text className="font-body text-xs text-muted leading-5">
                      Hệ thống đang chờ khách thuê chuyển tiền đặt cọc giữ chỗ
                      18.000.000đ vào Smart Contract khóa Escrow.
                    </Text>
                    <Button
                      className="mt-2 bg-warning"
                      onPress={handleConfirmLandlordDeposit}
                    >
                      Xác nhận nhận cọc (Demo)
                    </Button>
                  </View>
                ) : null}

                {steps.find(s => s.id === 'contract')?.status === 'current' ? (
                  <View className="bg-accent-soft border border-accent/20 rounded-2xl p-5 gap-3">
                    <Text className="font-display font-bold text-accent-DEFAULT text-sm">
                      Hợp đồng cho thuê chờ ký
                    </Text>
                    <Text className="font-body text-xs text-muted leading-5">
                      Khách thuê đã cọc và đang chờ chủ nhà thực hiện ký số xác
                      thực hợp đồng để kích hoạt hiệu lực thuê.
                    </Text>
                    <Button
                      className="mt-2 bg-accent-DEFAULT"
                      onPress={() => setShowSignModal(true)}
                    >
                      Đọc và Ký hợp đồng cho thuê
                    </Button>
                  </View>
                ) : null}

                {steps.find(s => s.id === 'payment')?.status === 'current' ? (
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
                        setSteps(updatedSteps)
                        Alert.alert(
                          'Thành công',
                          'Đã xác nhận đã nhận tiền thuê tháng đầu tiên!'
                        )
                      }}
                    >
                      Xác nhận đã nhận tiền (Demo)
                    </Button>
                  </View>
                ) : null}

                {steps.find(s => s.id === 'handover')?.status === 'current' ? (
                  <View className="bg-white border border-border rounded-2xl p-5 gap-4">
                    <Text className="font-display font-bold text-fg text-sm">
                      Biên bản bàn giao cho chủ nhà
                    </Text>
                    <Text className="font-body text-xs text-muted leading-5">
                      Xác nhận tình trạng tài sản nội thất trong phòng cùng với
                      khách thuê trước khi bàn giao chìa khóa.
                    </Text>

                    <View className="gap-2.5">
                      {Object.keys(handoverChecklist).map(key => (
                        <Pressable
                          key={key}
                          onPress={() =>
                            toggleHandoverItem(
                              key as keyof typeof handoverChecklist
                            )
                          }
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
                              className={`font-semibold text-xs ${handoverChecklist[key as keyof typeof handoverChecklist] === 'Tốt' ? 'text-success' : 'text-danger'}`}
                            >
                              {
                                handoverChecklist[
                                  key as keyof typeof handoverChecklist
                                ]
                              }
                            </Text>
                            <Ionicons
                              name="swap-horizontal"
                              size={14}
                              color="#A49389"
                            />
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
                ) : null}

                {steps.find(s => s.id === 'termination')?.status ===
                'current' ? (
                  <View className="bg-white border border-border rounded-2xl p-5 gap-4">
                    <Text className="font-display font-bold text-fg text-sm">
                      Tất toán & Duyệt giải tỏa Escrow
                    </Text>
                    <Text className="font-body text-xs text-muted leading-5">
                      Hợp đồng cho thuê đã hết hạn. Duyệt hoàn trả 35.500.000đ
                      tiền cọc từ tài khoản ký quỹ (sau khấu hao 500.000đ sửa
                      chữa) về ví khách thuê.
                    </Text>

                    {refundDone ? (
                      <View className="bg-success-soft border border-success/20 rounded-xl p-3 items-center gap-1.5">
                        <Ionicons
                          name="checkmark-circle"
                          size={20}
                          color="#6B8E4E"
                        />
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
                ) : null}
              </>
            )}

            {/* Steps Timeline Rail */}
            <View className="bg-surface border border-border rounded-2xl p-6">
              <JourneyRail steps={steps} />
            </View>
          </View>
        ) : null}

        {activeTab === 'transactions' ? (
          <View className="gap-4">
            <Text className="font-display font-bold text-base text-fg">
              {roleTab === 'tenant'
                ? 'Lịch hẹn xem phòng'
                : 'Lịch hẹn từ khách thuê'}
            </Text>
            {bookings.map(bk => (
              <TransactionCard
                key={bk.id}
                icon="calendar"
                title={bk.propertyTitle}
                subtitle={`Lịch hẹn: ${bk.visitAt}`}
                status={bk.status === 'confirmed' ? 'Đã xác nhận' : 'Chờ duyệt'}
                onPress={() => setSelectedTx({ type: 'booking', data: bk })}
              />
            ))}

            <Text className="font-display font-bold text-base text-fg mt-4">
              {roleTab === 'tenant' ? 'Hợp đồng thuê' : 'Hợp đồng cho thuê'}
            </Text>
            {contracts.map(ct => (
              <TransactionCard
                key={ct.id}
                icon="document-text"
                title={`Hợp đồng: ${ct.id}`}
                subtitle={`Thời hạn: ${ct.startDate} - ${ct.endDate}`}
                status={ct.status === 'active' ? 'Đang hiệu lực' : 'Chờ ký'}
                onPress={() => setSelectedTx({ type: 'contract', data: ct })}
              />
            ))}

            <Text className="font-display font-bold text-base text-fg mt-4">
              {roleTab === 'tenant' ? 'Hóa đơn thanh toán' : 'Hóa đơn cần thu'}
            </Text>
            {payments.map(pm => (
              <TransactionCard
                key={pm.id}
                icon="wallet"
                title={pm.title}
                subtitle={`Hạn thanh toán: ${pm.dueDate}`}
                status={
                  pm.status === 'paid'
                    ? 'Đã thanh toán'
                    : pm.status === 'due'
                      ? 'Chưa thanh toán'
                      : 'Đang xử lý'
                }
                onPress={() => setSelectedTx({ type: 'payment', data: pm })}
              />
            ))}
          </View>
        ) : null}

        {activeTab === 'blockchain' ? (
          <View className="gap-4">
            <View className="bg-surface border border-border rounded-2xl p-5 gap-3">
              <View className="flex-row items-center gap-2">
                <Ionicons
                  name="link"
                  size={18}
                  color={roleTab === 'tenant' ? '#C65A3A' : '#D4964B'}
                />
                <Text className="font-display font-bold text-fg text-sm">
                  Mã băm giao dịch
                </Text>
              </View>
              <Text className="font-body text-xs text-muted leading-5">
                Các mốc quan trọng được mã hóa và ghi chép bất biến trên
                Blockchain của hệ thống, giúp dễ dàng đối chứng và ngăn ngừa
                gian lận.
              </Text>
            </View>

            {records.map(log => (
              <View
                key={log.id}
                className="bg-surface border border-border rounded-xl p-4 gap-2"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <View className="h-2 w-2 rounded-full bg-success" />
                    <Text className="font-bold text-xs text-fg uppercase">
                      {log.event}
                    </Text>
                  </View>
                  <Text className="font-body text-[10px] text-muted">
                    {log.timestamp}
                  </Text>
                </View>
                <View className="flex-row justify-between items-center border-t border-border/60 pt-2.5 mt-1">
                  <Text className="font-body text-xs text-muted">Hash:</Text>
                  <Text className="font-mono text-xs text-primary">
                    {shortenHash(log.hash)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      {/* Transaction Details Modal */}
      <TransactionDetailsModal
        visible={selectedTx !== null}
        tx={selectedTx}
        onClose={() => setSelectedTx(null)}
      />

      {/* Contract Sign Modal */}
      <ContractSignModal
        visible={showSignModal}
        onClose={() => setShowSignModal(false)}
        onSign={
          roleTab === 'tenant' ? handleSignContract : handleSignLandlordContract
        }
      />
    </Screen>
  )
}
