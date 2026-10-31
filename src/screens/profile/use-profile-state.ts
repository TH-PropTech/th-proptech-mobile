import { useState, useCallback, useEffect } from 'react'
import { Alert } from 'react-native'
import { router } from 'expo-router'
import {
  BlockchainLog,
  RentalBill,
  MaintenanceTicket,
  ProfileTab,
  UseProfileStateResult,
} from './types'
import { ActiveSession, NotificationChannels } from './tab-security'
import {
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

  // KYC & Journey States — Khởi tạo isKycVerified dựa trên data thật từ login
  const [isKycVerified, setIsKycVerified] = useState(
    user.kycStatus === 'verified'
  )
  const [cccdUploaded, setCccdUploaded] = useState(false)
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

  const handleRoleChange = useCallback(
    (newRole: AppRole): void => {
      const resolved = resolveRole(newRole, user)
      if (resolved !== newRole) {
        Alert.alert('Không có quyền', 'Tài khoản của bạn không có vai trò này.')
      }
      setRole(resolved)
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

  const handleToggleLogExpand = useCallback((id: string): void => {
    setExpandedLogId(prev => (prev === id ? null : id))
  }, [])

  return {
    role,
    activeTab,
    setActiveTab,
    expandedLogId,
    setExpandedLogId,
    isKycVerified,
    cccdUploaded,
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
    handleKycUpload,
    handleVerifyKyc,
    handleNewMaintenanceTicket,
    handleApproveTicket,
    handleRoleChange,
    handleSignOut,
    handleToggleLogExpand,
  }
}
