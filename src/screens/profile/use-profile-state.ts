import { useState, useCallback, useEffect, useMemo } from 'react'
import { Alert } from 'react-native'
import { router } from 'expo-router'
import type {
  BlockchainLog,
  MaintenanceTicket,
  ProfileTab,
  UseProfileStateResult,
  ProfileDataStatus,
  ActiveSession,
  NotificationChannels,
} from './types'
import { useApp } from '@/hooks/use-app'
import { getDefaultRole, resolveRole, type AppRole } from '@/domain/role'
import {
  getMobileContracts,
  type MobileContract,
} from '@/features/contracts/api/contracts-api'
import { contractToBills } from './rental-journey'
import { apiClient } from '@/shared/api/api-client'

export function pickActiveContract(
  contracts: readonly MobileContract[]
): MobileContract | null {
  if (!contracts || contracts.length === 0) return null
  const priorities = [
    'active',
    'deposit-paid',
    'fully-signed-pending-deposit',
    'awaiting-signature',
    'deposit-pending',
    'draft',
  ]
  for (const status of priorities) {
    const match = contracts.find(c => c.status === status)
    if (match) return match
  }
  return contracts[0] || null
}

export function useProfileState(): UseProfileStateResult {
  const { user } = useApp()
  const [role, setRole] = useState<AppRole>(getDefaultRole(user))
  useEffect(() => {
    setRole(current => resolveRole(current, user))
  }, [user])

  const [activeTab, setActiveTab] = useState<ProfileTab>('progress')
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null)

  // 3-State data loading
  const [status, setStatus] = useState<ProfileDataStatus>('loading')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Contracts & Bills
  const [contracts, setContracts] = useState<MobileContract[]>([])

  // KYC States
  const [isKycVerified, setIsKycVerified] = useState(
    user.kycStatus === 'verified'
  )
  const [cccdUploaded, setCccdUploaded] = useState(false)

  // Maintenance Tickets
  const [maintenanceTickets, setMaintenanceTickets] = useState<
    MaintenanceTicket[]
  >([])
  const [newTicketTitle, setNewTicketTitle] = useState('')
  const [newTicketDesc, setNewTicketDesc] = useState('')

  // Passkey placeholder for backward compatibility
  const [hasPasskey, setHasPasskey] = useState(false)

  // Sessions and Notification Channels
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([])
  const [notifChannels, setNotifChannels] = useState<NotificationChannels>({
    email: true,
    push: true,
  })

  // Load contracts and real profile data
  const loadData = useCallback(async (): Promise<void> => {
    setStatus('loading')
    setErrorMessage(null)
    try {
      const contractList = await getMobileContracts()
      setContracts(Array.isArray(contractList) ? contractList : [])
      setStatus('ready')
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Không thể tải dữ liệu hợp đồng'
      setErrorMessage(msg)
      setStatus('error')
    }
  }, [])

  const loadSecuritySettings = useCallback(async (): Promise<void> => {
    try {
      const [sessionsResp, notifResp] = await Promise.allSettled([
        apiClient.get<{ items: ActiveSession[] }>('/users/me/sessions'),
        apiClient.get<{ email: boolean; push: boolean }>(
          '/users/me/notification-preferences'
        ),
      ])

      if (sessionsResp.status === 'fulfilled' && sessionsResp.value?.items) {
        setActiveSessions(sessionsResp.value.items)
      }
      if (notifResp.status === 'fulfilled' && notifResp.value) {
        setNotifChannels(notifResp.value)
      }
    } catch {
      // Keep defaults
    }
  }, [])

  useEffect(() => {
    void loadData()
    void loadSecuritySettings()
  }, [loadData, loadSecuritySettings])

  const activeContract = useMemo(
    () => pickActiveContract(contracts),
    [contracts]
  )

  const bills = useMemo(
    () => (activeContract ? contractToBills(activeContract) : []),
    [activeContract]
  )

  const firstMonthPaid = useMemo(
    () =>
      Boolean(
        activeContract &&
        ['active', 'completed', 'terminated'].includes(activeContract.status)
      ),
    [activeContract]
  )

  const blockchainLogs = useMemo(() => {
    const logs: BlockchainLog[] = []
    if (activeContract?.contractHash) {
      logs.push({
        id: `LOG-${activeContract.contractCode}`,
        event: 'LEASE_DEPLOYED',
        timestamp: activeContract.ledgerRecordedAt || '—',
        hash: activeContract.contractHash,
        status: 'verified',
      })
    }
    return logs
  }, [activeContract])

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
      createdAt: new Date().toISOString(),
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

  const handleRevokeSession = useCallback(
    async (sessionId: string): Promise<void> => {
      try {
        await apiClient.delete(`/users/me/sessions/${sessionId}`)
        setActiveSessions(prev => prev.filter(x => x.id !== sessionId))
        Alert.alert('Thành công', 'Đã đăng xuất phiên thiết bị từ xa.')
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Không thể thu hồi phiên'
        Alert.alert('Lỗi', msg)
      }
    },
    []
  )

  const handleToggleNotifChannel = useCallback(
    async (channel: 'email' | 'push'): Promise<void> => {
      const previous = { ...notifChannels }
      const updated = { ...notifChannels, [channel]: !notifChannels[channel] }
      setNotifChannels(updated)

      try {
        await apiClient.put('/users/me/notification-preferences', {
          email: updated.email,
          push: updated.push,
        })
      } catch {
        setNotifChannels(previous)
        Alert.alert('Lỗi', 'Không thể lưu cài đặt thông báo. Đã hoàn tác.')
      }
    },
    [notifChannels]
  )

  const handleEditProfile = useCallback(
    async (input: { fullName: string; phone?: string }): Promise<void> => {
      await apiClient.patch('/users/me', input)
    },
    []
  )

  return {
    role,
    activeTab,
    setActiveTab,
    expandedLogId,
    setExpandedLogId,
    isKycVerified,
    cccdUploaded,
    status,
    errorMessage,
    retry: loadData,
    contracts,
    activeContract,
    firstMonthPaid,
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
    handleRevokeSession,
    handleToggleNotifChannel,
    handleEditProfile,
  }
}
