import { useState, useMemo, useCallback, useEffect } from 'react'
import { Alert } from 'react-native'
import { router } from 'expo-router'
import {
  Property,
  BlockchainLog,
  RentalBill,
  MaintenanceTicket,
  ProfileTab,
  UseProfileStateResult,
} from './types'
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
import { useApp } from '@/hooks/use-app'
import { getDefaultRole, resolveRole, type AppRole } from '@/domain/role'

export function useProfileState(): UseProfileStateResult {
  const { user } = useApp()
  const [role, setRole] = useState<AppRole>(getDefaultRole(user))
  useEffect(() => {
    setRole(current => resolveRole(current, user))
  }, [user])
  const [activeTab, setActiveTab] = useState<ProfileTab>('progress')
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null)

  // Wallet & Property states — chưa có API liên kết ngân hàng thật nên
  // không hiển thị số dư/số tài khoản giả, chỉ theo dõi trạng thái "đã liên kết".
  const [walletConnected, setWalletConnected] = useState(false)
  const [walletAddress, setWalletAddress] = useState('')
  const [usdtBalance, setUsdtBalance] = useState(0)
  const [activePropertyId, setActivePropertyId] = useState('prop-1')
  const [showPropertyModal, setShowPropertyModal] = useState(false)

  // Modals visibility states
  const [showContractModal, setShowContractModal] = useState(false)
  const [contractViewOnly] = useState(false)
  const [showHandoverArchiveModal, setShowHandoverArchiveModal] =
    useState(false)
  const [showHandoverModal, setShowHandoverModal] = useState(false)

  // KYC & Journey States — Khởi tạo isKycVerified dựa trên data thật từ login
  const [isKycVerified, setIsKycVerified] = useState(
    user.kycStatus === 'verified'
  )
  const [cccdUploaded, setCccdUploaded] = useState(false)
  const [depositPaid] = useState(false)
  const [contractSigned] = useState(false)
  const [firstMonthPaid] = useState(false)
  const [handoverSigned] = useState(false)
  const [leaseTerminated] = useState(false)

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
  const [blockchainLogs] = useState<BlockchainLog[]>(INITIAL_BLOCKCHAIN_LOGS)
  const [bills] = useState<RentalBill[]>(INITIAL_BILLS)
  const [hasPasskey, setHasPasskey] = useState(false)
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>(
    INITIAL_ACTIVE_SESSIONS
  )
  const [notifChannels, setNotifChannels] = useState<NotificationChannels>(
    INITIAL_NOTIF_CHANNELS
  )

  const properties = INITIAL_PROPERTIES

  const activeProperty = useMemo(
    () =>
      (properties.find(p => p.id === activePropertyId) ||
        properties[0]) as Property,
    [properties, activePropertyId]
  )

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

  // Chưa có API liên kết ngân hàng thật cho mobile. Không giả lập số dư/số
  // tài khoản: chỉ bật/tắt một cờ "đã liên kết" trống để UI không bị vỡ.
  const handleConnectWallet = useCallback((): void => {
    if (walletConnected) {
      setWalletConnected(false)
      setWalletAddress('')
      setUsdtBalance(0)
      Alert.alert('Ngân hàng', 'Đã hủy liên kết tài khoản ngân hàng.')
    } else {
      Alert.alert(
        'Chưa liên kết',
        'Tính năng liên kết tài khoản ngân hàng chưa khả dụng trên ứng dụng di động. Vui lòng sử dụng quy trình thanh toán trong chi tiết hợp đồng.'
      )
    }
  }, [walletConnected])

  // Không có hành động đặt cọc/ký/thanh toán/bàn giao độc lập cho PROPERTY
  // giả định ở đây — các luồng này chạy thật tại màn chi tiết hợp đồng
  // (/contracts/[id]) với DepositActionCard/Settlement/Handover thật.
  const goToContractDetail = useCallback((): void => {
    router.push(`/contracts/${activeProperty.code}` as never)
  }, [activeProperty.code])

  const handlePayDeposit = useCallback((): void => {
    Alert.alert(
      'Chuyển đến hợp đồng',
      'Thanh toán đặt cọc được thực hiện trong chi tiết hợp đồng.',
      [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Đi tới', onPress: goToContractDetail },
      ]
    )
  }, [goToContractDetail])

  const handleOpenContractModal = useCallback((): void => {
    if (!isKycVerified) {
      Alert.alert('Cảnh báo', 'Vui lòng hoàn tất xác minh KYC trước.')
      return
    }
    goToContractDetail()
  }, [isKycVerified, goToContractDetail])

  const handleViewSignedContract = useCallback((): void => {
    goToContractDetail()
  }, [goToContractDetail])

  const handleSignContract = useCallback((): void => {
    setShowContractModal(false)
    goToContractDetail()
  }, [goToContractDetail])

  const handlePayRent = useCallback((): void => {
    goToContractDetail()
  }, [goToContractDetail])

  const handleConfirmHandover = useCallback((): void => {
    setShowHandoverModal(false)
    goToContractDetail()
  }, [goToContractDetail])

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
    Alert.alert('Thành công', 'Đã gửi yêu cầu bảo trì sự cố thiết bị!')
  }, [newTicketTitle, newTicketDesc])

  const handleApproveTicket = useCallback(
    (id: string): void => {
      if (role !== 'landlord') {
        Alert.alert('Không có quyền', 'Chỉ chủ nhà mới có thể phê duyệt.')
        return
      }
      setMaintenanceTickets(prev =>
        prev.map(t =>
          t.id === id
            ? { ...t, status: 'processing', cost: t.cost || 350000 }
            : t
        )
      )
      Alert.alert('Thành công', 'Đã phê duyệt yêu cầu bảo trì sửa chữa.')
    },
    [role]
  )

  const handleTerminateLease = useCallback((): void => {
    goToContractDetail()
  }, [goToContractDetail])

  const handlePropertyChange = useCallback(
    (propertyId: string): void => {
      setActivePropertyId(propertyId)
      setShowPropertyModal(false)
      const propName = properties.find(p => p.id === propertyId)?.name || ''
      Alert.alert('Chuyển căn hộ', `Đã chuyển sang quản lý: ${propName}`)
    },
    [properties]
  )

  const handleRoleChange = useCallback(
    (newRole: AppRole): void => {
      const resolved = resolveRole(newRole, user)
      if (resolved !== newRole) {
        Alert.alert('Không có quyền', 'Tài khoản của bạn không có vai trò này.')
      }
      setRole(resolved)
      setActivePropertyId('prop-1')
      setActiveTab('progress')
    },
    [user]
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
    if (leaseTerminated || handoverSigned) return 100
    if (firstMonthPaid) return 80
    if (contractSigned && depositPaid) return 60
    if (contractSigned) return 40
    return 20
  }, [
    leaseTerminated,
    handoverSigned,
    firstMonthPaid,
    contractSigned,
    depositPaid,
  ])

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
