import { useState, useMemo, useCallback } from 'react'
import { Alert } from 'react-native'
import { router } from 'expo-router'
import { Property, BlockchainLog, RentalBill, MaintenanceTicket } from './types'
import { ActiveSession, NotificationChannels } from './tab-security'
import { HandoverChecks } from './modal-handover'
import {
  INITIAL_PROPERTIES,
  INITIAL_MAINTENANCE_TICKETS,
  INITIAL_BLOCKCHAIN_LOGS,
  INITIAL_BILLS,
  INITIAL_ACTIVE_SESSIONS,
  INITIAL_NOTIF_CHANNELS,
} from './mock-data'

export interface UseProfileStateResult {
  role: 'tenant' | 'landlord'
  activeTab:
    | 'progress'
    | 'handbook'
    | 'bills'
    | 'maintenance'
    | 'blockchain'
    | 'security'
  setActiveTab: React.Dispatch<
    React.SetStateAction<
      | 'progress'
      | 'handbook'
      | 'bills'
      | 'maintenance'
      | 'blockchain'
      | 'security'
    >
  >
  expandedLogId: string | null
  setExpandedLogId: React.Dispatch<React.SetStateAction<string | null>>
  walletConnected: boolean
  walletAddress: string
  usdtBalance: number
  activePropertyId: string
  showPropertyModal: boolean
  setShowPropertyModal: React.Dispatch<React.SetStateAction<boolean>>
  showContractModal: boolean
  setShowContractModal: React.Dispatch<React.SetStateAction<boolean>>
  contractViewOnly: boolean
  showHandoverArchiveModal: boolean
  setShowHandoverArchiveModal: React.Dispatch<React.SetStateAction<boolean>>
  showHandoverModal: boolean
  setShowHandoverModal: React.Dispatch<React.SetStateAction<boolean>>
  isKycVerified: boolean
  cccdUploaded: boolean
  depositPaid: boolean
  contractSigned: boolean
  firstMonthPaid: boolean
  handoverSigned: boolean
  leaseTerminated: boolean
  handoverChecks: HandoverChecks
  setHandoverChecks: React.Dispatch<React.SetStateAction<HandoverChecks>>
  maintenanceTickets: MaintenanceTicket[]
  newTicketTitle: string
  setNewTicketTitle: React.Dispatch<React.SetStateAction<string>>
  newTicketDesc: string
  setNewTicketDesc: React.Dispatch<React.SetStateAction<string>>
  blockchainLogs: BlockchainLog[]
  bills: RentalBill[]
  hasPasskey: boolean
  setHasPasskey: React.Dispatch<React.SetStateAction<boolean>>
  activeSessions: ActiveSession[]
  setActiveSessions: React.Dispatch<React.SetStateAction<ActiveSession[]>>
  notifChannels: NotificationChannels
  setNotifChannels: React.Dispatch<React.SetStateAction<NotificationChannels>>
  properties: Property[]
  activeProperty: Property
  progressPercent: number
  handleKycUpload: () => void
  handleVerifyKyc: () => void
  handleConnectWallet: () => void
  handlePayDeposit: () => void
  handleOpenContractModal: () => void
  handleViewSignedContract: () => void
  handleSignContract: () => void
  handlePayRent: () => void
  handleConfirmHandover: () => void
  handleNewMaintenanceTicket: () => void
  handleApproveTicket: (id: string) => void
  handleTerminateLease: () => void
  handlePropertyChange: (propertyId: string) => void
  handleRoleChange: (newRole: 'tenant' | 'landlord') => void
  handleSignOut: (signOutFn: () => void) => void
  handleToggleLogExpand: (id: string) => void
}

export function useProfileState(): UseProfileStateResult {
  const [role, setRole] = useState<'tenant' | 'landlord'>('tenant')
  const [activeTab, setActiveTab] = useState<
    | 'progress'
    | 'handbook'
    | 'bills'
    | 'maintenance'
    | 'blockchain'
    | 'security'
  >('progress')
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null)

  // Wallet & Property states
  const [walletConnected, setWalletConnected] = useState(false)
  const [walletAddress, setWalletAddress] = useState('')
  const [usdtBalance, setUsdtBalance] = useState(1000)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [escrowBalance, setEscrowBalance] = useState(0)
  const [activePropertyId, setActivePropertyId] = useState('prop-1')
  const [showPropertyModal, setShowPropertyModal] = useState(false)

  // Modals visibility states
  const [showContractModal, setShowContractModal] = useState(false)
  const [contractViewOnly, setContractViewOnly] = useState(false)
  const [showHandoverArchiveModal, setShowHandoverArchiveModal] =
    useState(false)
  const [showHandoverModal, setShowHandoverModal] = useState(false)

  // KYC & Journey States
  const [isKycVerified, setIsKycVerified] = useState(false)
  const [cccdUploaded, setCccdUploaded] = useState(false)
  const [depositPaid, setDepositPaid] = useState(false)
  const [contractSigned, setContractSigned] = useState(false)
  const [firstMonthPaid, setFirstMonthPaid] = useState(false)
  const [handoverSigned, setHandoverSigned] = useState(false)
  const [leaseTerminated, setLeaseTerminated] = useState(false)

  const [handoverChecks, setHandoverChecks] = useState<HandoverChecks>({
    livingRoom: 'good',
    bedroom: 'good',
    kitchen: 'good',
    bathroom: 'good',
  })

  // Data lists states
  const [maintenanceTickets, setMaintenanceTickets] = useState<
    MaintenanceTicket[]
  >(INITIAL_MAINTENANCE_TICKETS)
  const [newTicketTitle, setNewTicketTitle] = useState('')
  const [newTicketDesc, setNewTicketDesc] = useState('')
  const [blockchainLogs, setBlockchainLogs] = useState<BlockchainLog[]>(
    INITIAL_BLOCKCHAIN_LOGS
  )
  const [bills, setBills] = useState<RentalBill[]>(INITIAL_BILLS)
  const [hasPasskey, setHasPasskey] = useState(false)
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>(
    INITIAL_ACTIVE_SESSIONS
  )
  const [notifChannels, setNotifChannels] = useState<NotificationChannels>(
    INITIAL_NOTIF_CHANNELS
  )

  const properties = INITIAL_PROPERTIES

  const handleKycUpload = useCallback((): void => {
    setCccdUploaded(true)
    Alert.alert('Thành công', 'Đã tải lên ảnh chụp CCCD thành công.')
  }, [])

  const handleVerifyKyc = useCallback((): void => {
    if (!cccdUploaded) {
      Alert.alert('Lỗi', 'Vui lòng tải lên ảnh CCCD trước.')
      return
    }
    setIsKycVerified(true)
    Alert.alert(
      'Thành công',
      'Danh tính (KYC) của bạn đã được xác minh thành công!'
    )
  }, [cccdUploaded])

  const handleConnectWallet = useCallback((): void => {
    if (walletConnected) {
      setWalletConnected(false)
      setWalletAddress('')
      setEscrowBalance(0)
      Alert.alert('Ngân hàng', 'Đã hủy liên kết tài khoản ngân hàng.')
    } else {
      setWalletConnected(true)
      setWalletAddress(
        role === 'tenant'
          ? 'Techcombank - 19023456789012'
          : 'Techcombank - 04382910301'
      )
      setUsdtBalance(role === 'tenant' ? 50000000 : 150000000)
      if (depositPaid && !leaseTerminated) {
        setEscrowBalance(18000000)
      }
      Alert.alert(
        'Ngân hàng',
        'Liên kết tài khoản ngân hàng Techcombank thành công!'
      )
    }
  }, [walletConnected, role, depositPaid, leaseTerminated])

  const handlePayDeposit = useCallback((): void => {
    setDepositPaid(true)
    setBills(prev =>
      prev.map(b =>
        b.id === 'BILL-DEP-001'
          ? {
              ...b,
              status: 'paid',
              txHash:
                '2d9a3b8e4f1a4e1272c41e8aa2206b7d27e3d09a25b18920138d89f2c1e8aa22',
            }
          : b
      )
    )
    if (walletConnected) {
      setEscrowBalance(18000000)
    }
    const newLog: BlockchainLog = {
      id: `LOG-${Date.now()}`,
      event: 'DEPOSIT_CONFIRMED',
      timestamp: 'Vừa xong',
      hash: '2d9a3b8e4f1a4e1272c41e8aa2206b7d27e3d09a25b18920138d89f2c1e8aa22',
      status: 'verified',
    }
    setBlockchainLogs(prev => [newLog, ...prev])
    Alert.alert(
      'Thành công',
      'Thanh toán tiền đặt cọc thành công! Tiền ký quỹ được chuyển và giữ an toàn tại ngân hàng Techcombank dưới sự giám sát của hệ thống Fabric.'
    )
  }, [walletConnected])

  const handleOpenContractModal = useCallback((): void => {
    if (!isKycVerified) {
      Alert.alert(
        'Cảnh báo',
        'Vui lòng hoàn tất xác minh KYC để kích hoạt chứng chỉ Fabric CA trước khi ký!'
      )
      return
    }
    if (!walletConnected) {
      Alert.alert(
        'Cảnh báo',
        'Vui lòng liên kết tài khoản ngân hàng để thực hiện thanh toán & ký hợp đồng!'
      )
      return
    }
    setContractViewOnly(false)
    setShowContractModal(true)
  }, [isKycVerified, walletConnected])

  const handleViewSignedContract = useCallback((): void => {
    setContractViewOnly(true)
    setShowContractModal(true)
  }, [])

  const handleSignContract = useCallback((): void => {
    setContractSigned(true)
    const newLog: BlockchainLog = {
      id: `LOG-${Date.now()}`,
      event: role === 'tenant' ? 'TENANT_SIGNED' : 'LANDLORD_SIGNED',
      timestamp: 'Vừa xong',
      hash: '8f319a9213cd990112d430a0be1c99f109b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1',
      status: 'verified',
    }
    setBlockchainLogs(prev => [newLog, ...prev])
    Alert.alert(
      'Thành công',
      role === 'tenant'
        ? 'Ký hợp đồng số thành công bằng chứng chỉ Fabric!'
        : 'Ký duyệt hợp đồng thành công bằng chứng chỉ Fabric!'
    )
  }, [role])

  const handlePayRent = useCallback((): void => {
    setFirstMonthPaid(true)
    setBills(prev =>
      prev.map(b =>
        b.id === 'BILL-RENT-001'
          ? {
              ...b,
              status: 'paid',
              txHash:
                '3a2c91ba40fe93b8219c009d12d4109b7d8e9f0a1b2c3d4e5f6g7h8i9j0k1l2m',
            }
          : b
      )
    )
    const newLog: BlockchainLog = {
      id: `LOG-${Date.now()}`,
      event: 'RENT_PAID_CONFIRMED',
      timestamp: 'Vừa xong',
      hash: '3a2c91ba40fe93b8219c009d12d4109b7d8e9f0a1b2c3d4e5f6g7h8i9j0k1l2m',
      status: 'verified',
    }
    setBlockchainLogs(prev => [newLog, ...prev])
    Alert.alert(
      'Thành công',
      'Thanh toán tiền nhà tháng đầu tiên thành công! Mã số khóa phòng điện tử đã được kích hoạt.'
    )
  }, [])

  const handleConfirmHandover = useCallback((): void => {
    setHandoverSigned(true)
    setShowHandoverModal(false)
    const newLog: BlockchainLog = {
      id: `LOG-${Date.now()}`,
      event: 'HANDOVER_SIGNED',
      timestamp: 'Vừa xong',
      hash: '5c9f9a9213cd990112d430a0be1c99f1a2098bcfd8e9f0a1b2c3d4e5f6g7h8i',
      status: 'verified',
    }
    setBlockchainLogs(prev => [newLog, ...prev])
    Alert.alert(
      'Thành công',
      role === 'tenant'
        ? 'Ký biên bản nhận bàn giao thành công với chứng chỉ Fabric!'
        : 'Xác nhận bàn giao căn hộ thành công với chứng chỉ Fabric!'
    )
  }, [role])

  const handleNewMaintenanceTicket = useCallback((): void => {
    if (!newTicketTitle.trim() || !newTicketDesc.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ tiêu đề và mô tả sự cố.')
      return
    }
    const newTicket: MaintenanceTicket = {
      id: `TCK-${Date.now()}`,
      title: newTicketTitle,
      description: newTicketDesc,
      status: 'pending',
      createdAt: 'Vừa xong',
    }
    setMaintenanceTickets(prev => [newTicket, ...prev])
    setNewTicketTitle('')
    setNewTicketDesc('')
    Alert.alert(
      'Thành công',
      'Đã gửi yêu cầu bảo trì sự cố thiết bị! Chủ nhà sẽ nhận được thông báo.'
    )
  }, [newTicketTitle, newTicketDesc])

  const handleApproveTicket = useCallback((id: string): void => {
    setMaintenanceTickets(prev =>
      prev.map(t =>
        t.id === id ? { ...t, status: 'processing', cost: t.cost || 350000 } : t
      )
    )
    const newLog: BlockchainLog = {
      id: `LOG-${Date.now()}`,
      event: 'MAINTENANCE_APPROVED_BY_LANDLORD',
      timestamp: 'Vừa xong',
      hash:
        Math.random().toString(16).substring(2, 10) +
        '27e3d09a25b18920138d89f2c1e8aa2206b7d8e9f0a1b2c3d4e5f6g7h8i9',
      status: 'verified',
    }
    setBlockchainLogs(prev => [newLog, ...prev])
    Alert.alert(
      'Thành công',
      'Đã phê duyệt yêu cầu bảo trì sửa chữa. Hệ thống đã liên hệ kỹ thuật viên.'
    )
  }, [])

  const handleTerminateLease = useCallback((): void => {
    setLeaseTerminated(true)
    setEscrowBalance(0)
    const newLog: BlockchainLog = {
      id: `LOG-${Date.now()}`,
      event: 'LEASE_TERMINATED',
      timestamp: 'Vừa xong',
      hash: '9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b7c8d9e0f1a2b3c4d5e6f7a8',
      status: 'verified',
    }
    setBlockchainLogs(prev => [newLog, ...prev])
    Alert.alert(
      'Thành công',
      'Thanh lý hợp đồng và giải tỏa tiền ký quỹ đặt cọc hoàn tất qua mạng Fabric.'
    )
  }, [])

  const handlePropertyChange = useCallback(
    (propertyId: string): void => {
      setActivePropertyId(propertyId)
      setShowPropertyModal(false)
      const propName = properties.find(p => p.id === propertyId)?.name || ''

      if (propertyId === 'prop-1') {
        setDepositPaid(true)
        setContractSigned(true)
        setFirstMonthPaid(true)
        setHandoverSigned(true)
        setLeaseTerminated(false)
        setEscrowBalance(walletConnected ? 18000000 : 0)
      } else {
        setDepositPaid(false)
        setContractSigned(false)
        setFirstMonthPaid(false)
        setHandoverSigned(false)
        setLeaseTerminated(false)
        setEscrowBalance(0)
      }

      Alert.alert('Chuyển căn hộ', `Đã chuyển sang quản lý: ${propName}`)
    },
    [properties, walletConnected]
  )

  const handleRoleChange = useCallback(
    (newRole: 'tenant' | 'landlord'): void => {
      setRole(newRole)
      setWalletConnected(false)
      setWalletAddress('')
      setEscrowBalance(0)
      setActivePropertyId('prop-1')
      setActiveTab('progress')
      setIsKycVerified(false)
      setCccdUploaded(false)
      setDepositPaid(false)
      setContractSigned(false)
      setFirstMonthPaid(false)
      setHandoverSigned(false)
      setLeaseTerminated(false)

      Alert.alert(
        'Chuyển vai trò',
        `Đã chuyển sang vai trò: ${newRole === 'tenant' ? 'Khách thuê' : 'Chủ nhà'}`
      )
    },
    []
  )

  const handleSignOut = useCallback((signOutFn: () => void): void => {
    Alert.alert(
      'Đăng xuất',
      'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Đồng ý',
          style: 'destructive',
          onPress: (): void => {
            signOutFn()
            router.replace('/(auth)/login')
          },
        },
      ]
    )
  }, [])

  const progressPercent = useMemo((): number => {
    if (leaseTerminated) return 100
    if (handoverSigned) return 100
    if (firstMonthPaid) return 80
    if (contractSigned) return 60
    if (depositPaid) return 40
    return 20
  }, [
    leaseTerminated,
    handoverSigned,
    firstMonthPaid,
    contractSigned,
    depositPaid,
  ])

  const activeProperty = useMemo(
    () =>
      (properties.find(p => p.id === activePropertyId) ||
        properties[0]) as Property,
    [properties, activePropertyId]
  )

  const handleToggleLogExpand = useCallback((id: string): void => {
    setExpandedLogId(prev => (prev === id ? null : id))
  }, [])

  return {
    role,
    activeTab,
    setActiveTab,
    expandedLogId,
    setExpandedLogId,
    walletConnected,
    walletAddress,
    usdtBalance,
    activePropertyId,
    showPropertyModal,
    setShowPropertyModal,
    showContractModal,
    setShowContractModal,
    contractViewOnly,
    showHandoverArchiveModal,
    setShowHandoverArchiveModal,
    showHandoverModal,
    setShowHandoverModal,
    isKycVerified,
    cccdUploaded,
    depositPaid,
    contractSigned,
    firstMonthPaid,
    handoverSigned,
    leaseTerminated,
    handoverChecks,
    setHandoverChecks,
    maintenanceTickets,
    newTicketTitle,
    setNewTicketTitle,
    newTicketDesc,
    setNewTicketDesc,
    blockchainLogs,
    bills,
    hasPasskey,
    setHasPasskey,
    activeSessions,
    setActiveSessions,
    notifChannels,
    setNotifChannels,
    properties,
    activeProperty,
    progressPercent,
    handleKycUpload,
    handleVerifyKyc,
    handleConnectWallet,
    handlePayDeposit,
    handleOpenContractModal,
    handleViewSignedContract,
    handleSignContract,
    handlePayRent,
    handleConfirmHandover,
    handleNewMaintenanceTicket,
    handleApproveTicket,
    handleTerminateLease,
    handlePropertyChange,
    handleRoleChange,
    handleSignOut,
    handleToggleLogExpand,
  }
}
