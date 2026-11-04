import { useEffect, useMemo, useState, useCallback } from 'react'
import { Alert } from 'react-native'
import { router } from 'expo-router'
import { getJourneyProgress, getNextJourneyStep } from '@/domain/journey'
import { getDefaultRole, resolveRole, type AppRole } from '@/domain/role'
import { mobileRepository } from '@/data/repository'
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

export type ActiveTab = 'progress' | 'transactions' | 'blockchain'

export interface UseJourneyStateResult {
  roleTab: AppRole
  setRoleTab: React.Dispatch<React.SetStateAction<AppRole>>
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
  handleApproveBooking: () => void
  handleConfirmLandlordDeposit: () => void
  handleSignLandlordContract: () => void
  handleConfirmLandlordHandover: () => void
  toggleHandoverItem: (
    key: 'livingRoom' | 'bedroom' | 'kitchen' | 'bathroom'
  ) => void
  setStepsAndTrigger: (updatedSteps: JourneyStep[]) => void
}

/** Raw journey steps plus the final digital handover step. */
function prepSteps(raw: JourneyStep[], mode: AppRole): JourneyStep[] {
  return [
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
  ]
}

export function useJourneyState(): UseJourneyStateResult {
  const { user } = useApp()
  const [roleTab, setRoleTab] = useState<AppRole>(getDefaultRole(user))
  useEffect(() => {
    setRoleTab(current => resolveRole(current, user))
  }, [user])
  const [activeTab, setActiveTab] = useState<ActiveTab>('progress')

  const [bookings, setBookings] = useState<Booking[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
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

    const loader =
      roleTab === 'tenant'
        ? mobileRepository.getJourney()
        : mobileRepository.getLandlordJourney()

    loader
      .then(data => {
        if (!active) return
        setSteps(prepSteps(data.steps, roleTab))
        setBookings(data.bookings)
        setContracts(data.contracts)
        setPayments(data.payments)
        setRecords(data.blockchainRecords)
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
  }, [roleTab])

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
    const data = await (roleTab === 'tenant'
      ? mobileRepository.getJourney()
      : mobileRepository.getLandlordJourney())
    setSteps(prepSteps(data.steps, roleTab))
    setBookings(data.bookings)
    setContracts(data.contracts)
    setPayments(data.payments)
    setRecords(data.blockchainRecords)
  }, [roleTab])

  const moveOut = useMoveOut(moveOutContractId)

  const steps = useMemo<JourneyStep[]>(() => {
    if (!moveOutContractId || moveOut.stage === 'not-started') return rawSteps
    const view = getMoveOutStageView(moveOut.stage)
    return [
      ...rawSteps,
      {
        id: 'move-out',
        label: 'Trả nhà & hoàn cọc',
        status: view.journeyStatus,
        description: view.description,
      },
    ]
  }, [rawSteps, moveOutContractId, moveOut.stage])

  const progress = getJourneyProgress(steps)
  const nextStep = getNextJourneyStep(steps)

  // Các bước ký/thanh toán/bàn giao thực hiện qua quy trình hợp đồng thật
  // tại /contracts/[id]; không còn ghi nhận hash giả hay cập nhật trạng thái
  // "thành công" cục bộ ở đây.
  const goToActiveContract = useCallback((): void => {
    const contractId = contracts[0]?.id
    if (!contractId) {
      Alert.alert(
        'Chưa có hợp đồng',
        'Hiện chưa có hợp đồng nào để thực hiện bước này.'
      )
      return
    }
    router.push(`/contracts/${contractId}` as never)
  }, [contracts])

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
  const handleApproveBooking = useCallback((): void => {
    goToActiveContract()
  }, [goToActiveContract])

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
    handleConfirmLandlordDeposit,
    handleSignLandlordContract,
    handleConfirmLandlordHandover,
    toggleHandoverItem,
    setStepsAndTrigger,
  }
}
