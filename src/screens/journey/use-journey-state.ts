import { useEffect, useMemo, useState, useCallback } from 'react'
import { Alert } from 'react-native'
import { router } from 'expo-router'
import { getJourneyProgress, getNextJourneyStep } from '@/domain/journey'
import type { AppRole } from '@/domain/role'
import { loadJourney } from '@/features/journey/api/journey-api'
import {
  approveBooking,
  rejectBooking,
} from '@/features/appointments/api/appointments-api'
import {
  loadJourneyItems,
  type JourneyItem,
} from '@/features/journey/api/journey-items'
import { useApp } from '@/hooks/use-app'
import { getMobileContracts } from '@/features/contracts/api/contracts-api'
import {
  useMoveOut,
  type MoveOutState,
} from '@/features/contracts/components/use-move-out'
import { getMoveOutStageView } from '@/features/contracts/components/move-out-state'
import type { TxData } from '@/features/journey/journey-modals'
import type {
  JourneyStep,
  Booking,
  Contract,
  Payment,
  BlockchainRecord,
} from '@/domain/types'

export type ActiveTab = 'progress' | 'transactions'

export interface UseJourneyStateResult {
  roleTab: AppRole
  setRoleTab: (role: AppRole) => void
  activeTab: ActiveTab
  setActiveTab: React.Dispatch<React.SetStateAction<ActiveTab>>
  steps: JourneyStep[]
  setSteps: React.Dispatch<React.SetStateAction<JourneyStep[]>>
  bookings: Booking[]
  setBookings: React.Dispatch<React.SetStateAction<Booking[]>>
  items: JourneyItem[]
  activeItem: JourneyItem | null
  contracts: Contract[]
  setContracts: React.Dispatch<React.SetStateAction<Contract[]>>
  activeContract: Contract | null
  selectedContractId: string | null
  setSelectedContractId: React.Dispatch<React.SetStateAction<string | null>>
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
  moveOut: MoveOutState
  moveOutContractId: string | null
  progress: number
  nextStep: JourneyStep | undefined
  isLoading: boolean
  loadError: string | null
  reload: () => Promise<void>
  handlePayDeposit: () => void
  handleSignContract: () => void
  handlePayFirstRent: () => void
  handleConfirmHandover: () => void
  handleApproveBooking: () => Promise<void>
  handleRejectBooking: (reason: string) => Promise<void>
  handleConfirmLandlordDeposit: () => void
  handleSignLandlordContract: () => void
  handleConfirmLandlordHandover: () => void
  toggleHandoverItem: (
    key: 'livingRoom' | 'bedroom' | 'kitchen' | 'bathroom'
  ) => void
  setStepsAndTrigger: (updatedSteps: JourneyStep[]) => void
}

export interface UseJourneyStateOptions {
  itemId?: string | undefined
}

export function useJourneyState(
  options?: UseJourneyStateOptions
): UseJourneyStateResult {
  const { user, role: roleTab, setRole: setRoleTab } = useApp()
  const kycStatus = user.kycStatus
  const [activeTab, setActiveTab] = useState<ActiveTab>('progress')

  const [items, setItems] = useState<JourneyItem[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [activeContract, setActiveContract] = useState<Contract | null>(null)
  const [selectedContractId, setSelectedContractId] = useState<string | null>(
    null
  )
  const [payments, setPayments] = useState<Payment[]>([])
  const [records, setRecords] = useState<BlockchainRecord[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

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
  const [rawSteps, setSteps] = useState<JourneyStep[]>([])
  const [moveOutContractId, setMoveOutContractId] = useState<string | null>(
    null
  )

  useEffect(() => {
    let active = true
    setSignature('')
    setHandoverChecklist({
      livingRoom: 'Tốt',
      bedroom: 'Tốt',
      kitchen: 'Tốt',
      bathroom: 'Tốt',
    })
    setLoadError(null)
    setIsLoading(true)

    Promise.all([
      loadJourney(roleTab, kycStatus, selectedContractId),
      loadJourneyItems(roleTab, kycStatus),
    ])
      .then(([data, loadedItems]) => {
        if (!active) return
        setSteps(data.steps)
        setBookings(data.bookings)
        setContracts(data.contracts)
        setActiveContract(data.activeContract)
        setPayments(data.payments)
        setRecords(data.blockchainRecords)
        setItems(loadedItems)
      })
      .catch(err => {
        if (!active) return
        // eslint-disable-next-line no-console
        console.warn('Failed to load journey data:', err)
        setLoadError('Không thể tải tiến trình hồ sơ thuê. Vui lòng thử lại.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return (): void => {
      active = false
    }
  }, [roleTab, kycStatus, selectedContractId])

  // Bước trả nhà & hoàn cọc dùng dữ liệu hợp đồng thật, không thuộc luồng demo.
  useEffect(() => {
    let active = true
    setMoveOutContractId(null)
    if (roleTab !== 'tenant') return
    getMobileContracts()
      .then(list => {
        if (!active) return
        const found = list.find(
          c => c.status === 'active' || c.status === 'terminated'
        )
        setMoveOutContractId(found?._id ?? null)
      })
      .catch(err => {
        if (active && process.env.NODE_ENV !== 'production') {
          // eslint-disable-next-line no-console
          console.warn('Failed to load real contracts for move-out:', err)
        }
      })
    return (): void => {
      active = false
    }
  }, [roleTab])

  /** Re-reads the journey from the server without resetting the signing forms. */
  const reload = useCallback(async (): Promise<void> => {
    const [data, loadedItems] = await Promise.all([
      loadJourney(roleTab, kycStatus, selectedContractId),
      loadJourneyItems(roleTab, kycStatus),
    ])
    setSteps(data.steps)
    setBookings(data.bookings)
    setContracts(data.contracts)
    setActiveContract(data.activeContract)
    setPayments(data.payments)
    setRecords(data.blockchainRecords)
    setItems(loadedItems)
  }, [roleTab, kycStatus, selectedContractId])

  const targetItemId = options?.itemId
  const activeItem = useMemo<JourneyItem | null>(() => {
    if (!targetItemId) return null
    return items.find(item => item.id === targetItemId) ?? null
  }, [items, targetItemId])

  const scopedSteps = activeItem ? activeItem.steps : rawSteps
  const scopedBookings = activeItem ? activeItem.bookings : bookings
  const scopedContracts = activeItem ? activeItem.contracts : contracts
  const scopedPayments = activeItem ? activeItem.payments : payments
  const scopedRecords = activeItem ? activeItem.records : records

  const moveOut = useMoveOut(
    activeItem ? activeItem.contractId : moveOutContractId
  )

  const steps = useMemo<JourneyStep[]>(() => {
    const targetContractId = activeItem
      ? activeItem.contractId
      : moveOutContractId
    if (!targetContractId || moveOut.stage === 'not-started') return scopedSteps
    const view = getMoveOutStageView(moveOut.stage)
    return [
      ...scopedSteps,
      {
        id: 'move-out',
        label: 'Trả nhà & hoàn cọc',
        status: view.journeyStatus,
        description: view.description,
      },
    ]
  }, [scopedSteps, activeItem, moveOutContractId, moveOut.stage])

  const progress = getJourneyProgress(steps)
  const nextStep = getNextJourneyStep(steps)

  // Các bước ký/thanh toán/bàn giao thực hiện qua quy trình hợp đồng thật
  // tại /contracts/[id]; không còn ghi nhận hash giả hay cập nhật trạng thái
  // "thành công" cục bộ ở đây.
  const goToActiveContract = useCallback((): void => {
    const contractId =
      activeItem?.contractId ?? activeContract?.id ?? contracts[0]?.id
    if (!contractId) {
      Alert.alert(
        'Chưa có hợp đồng',
        'Hiện chưa có hợp đồng nào để thực hiện bước này.'
      )
      return
    }
    router.push(`/contracts/${contractId}` as never)
  }, [activeItem, activeContract, contracts])

  const handlePayDeposit = useCallback((): void => {
    goToActiveContract()
  }, [goToActiveContract])

  const handleSignContract = useCallback((): void => {
    setShowSignModal(false)
    goToActiveContract()
  }, [goToActiveContract])

  const handlePayFirstRent = useCallback((): void => {
    goToActiveContract()
  }, [goToActiveContract])

  const handleConfirmHandover = useCallback((): void => {
    if (!signature.trim()) {
      Alert.alert('Lưu ý', 'Vui lòng nhập họ tên làm chữ ký xác nhận bàn giao.')
      return
    }
    goToActiveContract()
  }, [signature, goToActiveContract])

  // Landlord Actions
  const pendingBooking = useMemo(
    () => scopedBookings.find(b => b.status === 'pending') ?? null,
    [scopedBookings]
  )

  const handleApproveBooking = useCallback(async (): Promise<void> => {
    if (!pendingBooking) {
      goToActiveContract()
      return
    }
    try {
      await approveBooking(pendingBooking.id)
      Alert.alert('Thành công', 'Đã duyệt lịch hẹn xem căn hộ.')
      await reload()
    } catch (err) {
      Alert.alert(
        'Không thể duyệt',
        err instanceof Error ? err.message : 'Vui lòng thử lại sau.'
      )
    }
  }, [pendingBooking, goToActiveContract, reload])

  const handleRejectBooking = useCallback(
    async (reason: string): Promise<void> => {
      if (!pendingBooking) return
      try {
        await rejectBooking(pendingBooking.id, reason)
        Alert.alert('Thành công', 'Đã từ chối lịch hẹn xem căn hộ.')
        await reload()
      } catch (err) {
        Alert.alert(
          'Không thể từ chối',
          err instanceof Error ? err.message : 'Vui lòng thử lại sau.'
        )
      }
    },
    [pendingBooking, reload]
  )

  const handleConfirmLandlordDeposit = useCallback((): void => {
    goToActiveContract()
  }, [goToActiveContract])

  const handleSignLandlordContract = useCallback((): void => {
    setShowSignModal(false)
    goToActiveContract()
  }, [goToActiveContract])

  const handleConfirmLandlordHandover = useCallback((): void => {
    if (!signature.trim()) {
      Alert.alert('Lưu ý', 'Vui lòng nhập họ tên để ký xác nhận bàn giao.')
      return
    }
    goToActiveContract()
  }, [signature, goToActiveContract])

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
    bookings: scopedBookings,
    setBookings,
    items,
    activeItem,
    contracts: scopedContracts,
    setContracts,
    activeContract,
    selectedContractId,
    setSelectedContractId,
    payments: scopedPayments,
    setPayments,
    records: scopedRecords,
    setRecords,
    selectedTx,
    setSelectedTx,
    showSignModal,
    setShowSignModal,
    handoverChecklist,
    setHandoverChecklist,
    signature,
    setSignature,
    moveOut,
    moveOutContractId,
    progress,
    nextStep,
    isLoading,
    loadError,
    reload,
    handlePayDeposit,
    handleSignContract,
    handlePayFirstRent,
    handleConfirmHandover,
    handleApproveBooking,
    handleRejectBooking,
    handleConfirmLandlordDeposit,
    handleSignLandlordContract,
    handleConfirmLandlordHandover,
    toggleHandoverItem,
    setStepsAndTrigger,
  }
}
