import { useEffect, useState, useCallback } from 'react'
import { Alert } from 'react-native'
import { getJourneyProgress, getNextJourneyStep } from '@/domain/journey'
import { mobileRepository } from '@/data/repository'
import type { TxData } from '@/features/journey/journey-modals'
import type {
  JourneyStep,
  Booking,
  Contract,
  Payment,
  BlockchainRecord,
} from '@/domain/types'

export type ActiveTab = 'progress' | 'transactions' | 'blockchain'

export interface UseJourneyStateResult {
  roleTab: 'tenant' | 'landlord'
  setRoleTab: React.Dispatch<React.SetStateAction<'tenant' | 'landlord'>>
  activeTab: ActiveTab
  setActiveTab: React.Dispatch<React.SetStateAction<ActiveTab>>
  steps: JourneyStep[]
  setSteps: React.Dispatch<React.SetStateAction<JourneyStep[]>>
  bookings: Booking[]
  setBookings: React.Dispatch<React.SetStateAction<Booking[]>>
  contracts: Contract[]
  setContracts: React.Dispatch<React.SetStateAction<Contract[]>>
  payments: Payment[]
  setPayments: React.Dispatch<React.SetStateAction<Payment[]>>
  records: BlockchainRecord[]
  setRecords: React.Dispatch<React.SetStateAction<BlockchainRecord[]>>
  selectedTx: { type: 'booking' | 'contract' | 'payment'; data: TxData } | null
  setSelectedTx: React.Dispatch<
    React.SetStateAction<{
      type: 'booking' | 'contract' | 'payment'
      data: TxData
    } | null>
  >
  showSignModal: boolean
  setShowSignModal: React.Dispatch<React.SetStateAction<boolean>>
  handoverChecklist: {
    livingRoom: string
    bedroom: string
    kitchen: string
    bathroom: string
  }
  setHandoverChecklist: React.Dispatch<
    React.SetStateAction<{
      livingRoom: string
      bedroom: string
      kitchen: string
      bathroom: string
    }>
  >
  signature: string
  setSignature: React.Dispatch<React.SetStateAction<string>>
  refundDone: boolean
  setRefundDone: React.Dispatch<React.SetStateAction<boolean>>
  progress: number
  nextStep: JourneyStep | undefined
  handlePayDeposit: () => void
  handleSignContract: () => void
  handlePayFirstRent: () => void
  handleConfirmHandover: () => void
  handleWithdrawEscrow: () => void
  handleApproveBooking: () => void
  handleConfirmLandlordDeposit: () => void
  handleSignLandlordContract: () => void
  handleConfirmLandlordHandover: () => void
  handleApproveEscrowRelease: () => void
  toggleHandoverItem: (
    key: 'livingRoom' | 'bedroom' | 'kitchen' | 'bathroom'
  ) => void
  setStepsAndTrigger: (updatedSteps: JourneyStep[]) => void
}

export function useJourneyState(): UseJourneyStateResult {
  const [roleTab, setRoleTab] = useState<'tenant' | 'landlord'>('tenant')
  const [activeTab, setActiveTab] = useState<ActiveTab>('progress')

  const [steps, setSteps] = useState<JourneyStep[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [records, setRecords] = useState<BlockchainRecord[]>([])

  const [selectedTx, setSelectedTx] = useState<{
    type: 'booking' | 'contract' | 'payment'
    data: TxData
  } | null>(null)
  const [showSignModal, setShowSignModal] = useState(false)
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

    const prepSteps = (
      raw: JourneyStep[],
      mode: 'tenant' | 'landlord'
    ): JourneyStep[] => [
      ...raw,
      {
        id: 'handover',
        label: 'Bàn giao số',
        status: 'upcoming',
        description:
          mode === 'tenant'
            ? 'Kiểm tra hiện trạng thiết bị và ký số nhận phòng.'
            : 'Xác nhận hiện trạng thiết bị bàn giao cho khách.',
      },
      {
        id: 'termination',
        label: mode === 'tenant' ? 'Thanh lý hoàn cọc' : 'Thanh lý giải tỏa',
        status: 'upcoming',
        description:
          mode === 'tenant'
            ? 'Yêu cầu thanh lý và hoàn trả tiền đặt cọc từ Escrow.'
            : 'Duyệt thanh lý và hoàn trả tiền cọc ký quỹ.',
      },
    ]

    if (roleTab === 'tenant') {
      void mobileRepository.getJourney().then(data => {
        setSteps(prepSteps(data.steps, 'tenant'))
        setBookings(data.bookings)
        setContracts(data.contracts)
        setPayments(data.payments)
        setRecords(data.blockchainRecords)
      })
    } else {
      void mobileRepository.getLandlordJourney().then(data => {
        setSteps(prepSteps(data.steps, 'landlord'))
        setBookings(data.bookings)
        setContracts(data.contracts)
        setPayments(data.payments)
        setRecords(data.blockchainRecords)
      })
    }
  }, [roleTab])

  const progress = getJourneyProgress(steps)
  const nextStep = getNextJourneyStep(steps)

  const updateStep = useCallback(
    (id: string, updates: Partial<JourneyStep>): void => {
      setSteps(prev => prev.map(s => (s.id === id ? { ...s, ...updates } : s)))
    },
    []
  )

  const addRecord = useCallback((event: string, hash: string): void => {
    const newRecord: BlockchainRecord = {
      id: `LOG-${Date.now()}`,
      event,
      timestamp: 'Vừa xong',
      hash,
      status: 'verified',
    }
    setRecords(prev => [newRecord, ...prev])
  }, [])

  // Tenant Actions
  const handlePayDeposit = useCallback((): void => {
    updateStep('deposit', {
      status: 'completed',
      proofHash: '0x2d9a3b8e4f1a4e12',
      description: 'Đặt cọc đã được ghi nhận trên blockchain.',
    })
    updateStep('contract', { status: 'current' })
    setPayments(prev =>
      prev.map(p =>
        p.id === 'PAY-DEP-0048'
          ? {
              ...p,
              status: 'paid',
              method: 'Chuyển khoản ngân hàng',
              transactionHash: '0x2d9a3b8e4f1a4e12',
            }
          : p
      )
    )
    addRecord('DEPOSIT_CONFIRMED', '0x2d9a3b8e4f1a4e1272c41e8aa2206b7d')
    Alert.alert(
      'Thành công',
      'Đặt cọc giữ chỗ 18.000.000đ thành công và đã được hash lên Blockchain!'
    )
  }, [updateStep, addRecord])

  const handleSignContract = useCallback((): void => {
    updateStep('contract', {
      status: 'completed',
      proofHash: '0x8f319a9213cd9901',
      description: 'Hợp đồng được ký bởi 2 bên và băm bảo mật.',
    })
    updateStep('payment', { status: 'current' })
    setContracts(prev =>
      prev.map(c =>
        c.id === 'CTR-2026-0048'
          ? { ...c, status: 'active', signedByTenant: true }
          : c
      )
    )
    addRecord('CONTRACT_SIGNED', '0x8f319a9213cd990112d430a0be1c99f1')
    setShowSignModal(false)
    Alert.alert(
      'Thành công',
      'Ký hợp đồng thuê nhà thành công. Mã hash lưu trữ đã được xác thực!'
    )
  }, [updateStep, addRecord])

  const handlePayFirstRent = useCallback((): void => {
    updateStep('payment', {
      status: 'completed',
      proofHash: '0x3f1a2b9c3d4e5f6g',
      description: 'Tiền thuê tháng đầu tiên đã được ghi nhận.',
    })
    updateStep('handover', { status: 'current' })
    addRecord('RENT_PAID', '0x3f1a2b9c3d4e5f6g7h8i9j0k1l2m3n4o')
    Alert.alert('Thành công', 'Thanh toán tiền nhà tháng đầu tiên thành công!')
  }, [updateStep, addRecord])

  const handleConfirmHandover = useCallback((): void => {
    if (!signature.trim()) {
      Alert.alert('Lưu ý', 'Vui lòng nhập họ tên làm chữ ký xác nhận bàn giao.')
      return
    }
    updateStep('handover', {
      status: 'completed',
      proofHash: '0x4f5g6h7i8j9k0l1m',
      description: 'Biên bản bàn giao đã ký số bởi khách thuê.',
    })
    updateStep('termination', { status: 'current' })
    addRecord('HANDOVER_VERIFIED', '0x4f5g6h7i8j9k0l1m2n3o4p5q6r7s8t9u')
    Alert.alert(
      'Thành công',
      'Ký xác nhận biên bản bàn giao căn hộ thành công!'
    )
  }, [signature, updateStep, addRecord])

  const handleWithdrawEscrow = useCallback((): void => {
    setRefundDone(true)
    updateStep('termination', {
      status: 'completed',
      proofHash: '0x5q6r7s8t9u0v1w2x',
      description: 'Thanh lý hoàn tất và hoàn tiền từ Escrow.',
    })
    addRecord('ESCROW_REFUNDED', '0x5q6r7s8t9u0v1w2x3y4z5a6b7c8d9e0f')
    Alert.alert(
      'Thành công',
      'Giao dịch giải tỏa Escrow thành công! 35.500.000đ đã được chuyển về tài khoản ngân hàng của bạn.'
    )
  }, [updateStep, addRecord])

  // Landlord Actions
  const handleApproveBooking = useCallback((): void => {
    updateStep('booking', {
      status: 'completed',
      proofHash: '0xabc123bookinghash',
      description: 'Lịch hẹn xem nhà đã được chủ nhà duyệt.',
    })
    updateStep('deposit', { status: 'current' })
    setBookings(prev =>
      prev.map(b =>
        b.id === 'BK-LAND-2026' ? { ...b, status: 'confirmed' } : b
      )
    )
    addRecord(
      'BOOKING_APPROVED_BY_LANDLORD',
      '0xabc123bookinghash72c41e8aa2206b7d'
    )
    Alert.alert(
      'Thành công',
      'Phê duyệt lịch xem phòng của khách thuê thành công!'
    )
  }, [updateStep, addRecord])

  const handleConfirmLandlordDeposit = useCallback((): void => {
    updateStep('deposit', {
      status: 'completed',
      proofHash: '0x2d9a3b8e4f1a4e12',
      description: 'Khoản cọc giữ chỗ đã được khóa vào Smart Contract Escrow.',
    })
    updateStep('contract', { status: 'current' })
    setPayments(prev =>
      prev.map(p =>
        p.id === 'PAY-LAND-DEP'
          ? {
              ...p,
              status: 'paid',
              method: 'Smart Contract Escrow',
              transactionHash: '0x2d9a3b8e4f1a4e12',
            }
          : p
      )
    )
    addRecord('DEPOSIT_LOCKED_IN_ESCROW', '0x2d9a3b8e4f1a4e1272c41e8aa2206b7d')
    Alert.alert(
      'Thành công',
      'Đã xác nhận nhận cọc ký quỹ 18.000.000đ từ khách thuê!'
    )
  }, [updateStep, addRecord])

  const handleSignLandlordContract = useCallback((): void => {
    updateStep('contract', {
      status: 'completed',
      proofHash: '0x8f319a9213cd9901',
      description: 'Chủ nhà đã ký số hợp đồng thuê nhà.',
    })
    updateStep('payment', { status: 'current' })
    setContracts(prev =>
      prev.map(c =>
        c.id === 'CTR-LAND-0048'
          ? { ...c, status: 'active', signedByTenant: true }
          : c
      )
    )
    addRecord(
      'CONTRACT_SIGNED_BY_LANDLORD',
      '0x8f319a9213cd990112d430a0be1c99f1'
    )
    setShowSignModal(false)
    Alert.alert('Thành công', 'Chủ nhà ký số hợp đồng thuê thành công!')
  }, [updateStep, addRecord])

  const handleConfirmLandlordHandover = useCallback((): void => {
    if (!signature.trim()) {
      Alert.alert('Lưu ý', 'Vui lòng nhập họ tên để ký xác nhận bàn giao.')
      return
    }
    updateStep('handover', {
      status: 'completed',
      proofHash: '0x4f5g6h7i8j9k0l1m',
      description: 'Biên bản bàn giao đã ký số bởi chủ nhà.',
    })
    updateStep('termination', { status: 'current' })
    addRecord(
      'HANDOVER_VERIFIED_BY_LANDLORD',
      '0x4f5g6h7i8j9k0l1m2n3o4p5q6r7s8t9u'
    )
    Alert.alert('Thành công', 'Chủ nhà xác nhận bàn giao căn hộ thành công!')
  }, [signature, updateStep, addRecord])

  const handleApproveEscrowRelease = useCallback((): void => {
    setRefundDone(true)
    updateStep('termination', {
      status: 'completed',
      proofHash: '0x5q6r7s8t9u0v1w2x',
      description: 'Thanh lý hoàn tất và giải tỏa Escrow.',
    })
    addRecord(
      'ESCROW_RELEASED_BY_LANDLORD',
      '0x5q6r7s8t9u0v1w2x3y4z5a6b7c8d9e0f'
    )
    Alert.alert(
      'Thành công',
      'Đã phê duyệt tất toán hợp đồng và giải tỏa cọc ký quỹ 35.500.000đ về tài khoản ngân hàng khách thuê!'
    )
  }, [updateStep, addRecord])

  const toggleHandoverItem = useCallback(
    (key: 'livingRoom' | 'bedroom' | 'kitchen' | 'bathroom'): void => {
      setHandoverChecklist(prev => ({
        ...prev,
        [key]: prev[key] === 'Tốt' ? 'Có lỗi' : 'Tốt',
      }))
    },
    []
  )

  const setStepsAndTrigger = useCallback(
    (updatedSteps: JourneyStep[]): void => {
      setSteps(updatedSteps)
    },
    []
  )

  return {
    roleTab,
    setRoleTab,
    activeTab,
    setActiveTab,
    steps,
    setSteps,
    bookings,
    setBookings,
    contracts,
    setContracts,
    payments,
    setPayments,
    records,
    setRecords,
    selectedTx,
    setSelectedTx,
    showSignModal,
    setShowSignModal,
    handoverChecklist,
    setHandoverChecklist,
    signature,
    setSignature,
    refundDone,
    setRefundDone,
    progress,
    nextStep,
    handlePayDeposit,
    handleSignContract,
    handlePayFirstRent,
    handleConfirmHandover,
    handleWithdrawEscrow,
    handleApproveBooking,
    handleConfirmLandlordDeposit,
    handleSignLandlordContract,
    handleConfirmLandlordHandover,
    handleApproveEscrowRelease,
    toggleHandoverItem,
    setStepsAndTrigger,
  }
}
