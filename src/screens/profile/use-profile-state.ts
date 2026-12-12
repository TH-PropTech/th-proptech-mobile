import { useState, useCallback, useEffect, useMemo } from 'react'
import { Alert } from 'react-native'
import { router } from 'expo-router'
import type {
  BlockchainLog,
  ProfileTab,
  UseProfileStateResult,
  ProfileDataStatus,
  ActiveSession,
  NotificationChannels,
} from './types'
import { useApp } from '@/hooks/use-app'
import { resolveRole, type AppRole } from '@/domain/role'
import {
  getMobileContracts,
  type MobileContract,
} from '@/features/contracts/api/contracts-api'
import {
  getMobilePayments,
  type MobilePayment,
} from '@/features/payments/api/payments-api'
import {
  contractName,
  contractToBills,
  contractsForBills,
  paymentsToBills,
} from './rental-journey'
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
  const { user, role, setRole } = useApp()

  const [activeTab, setActiveTab] = useState<ProfileTab>('handbook')
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null)

  // 3-State data loading
  const [status, setStatus] = useState<ProfileDataStatus>('loading')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Contracts & Bills
  const [contracts, setContracts] = useState<MobileContract[]>([])

  // Thanh toán thật theo hợp đồng; hợp đồng lỗi nằm trong failedBillIds.
  const [paymentsByContract, setPaymentsByContract] = useState<
    Record<string, MobilePayment[]>
  >({})
  const [failedBillIds, setFailedBillIds] = useState<string[]>([])

  // KYC States
  const isKycVerified = user.kycStatus === 'verified'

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

  const billContracts = useMemo(() => contractsForBills(contracts), [contracts])

  // shortcut: một request/hợp đồng, đủ cho vài căn; >10 hợp đồng thì cần endpoint gộp theo người thuê.
  const loadPayments = useCallback(async (): Promise<void> => {
    const targets = billContracts.filter(c => c.status !== 'draft')
    const results = await Promise.allSettled(
      targets.map(c => getMobilePayments(c._id))
    )
    const next: Record<string, MobilePayment[]> = {}
    const failed: string[] = []
    results.forEach((r, i) => {
      const id = targets[i]?._id
      if (!id) return
      if (r.status === 'fulfilled') {
        next[id] = Array.isArray(r.value) ? r.value : []
      } else {
        failed.push(id)
      }
    })
    setPaymentsByContract(next)
    setFailedBillIds(failed)
  }, [billContracts])

  useEffect(() => {
    if (role === 'tenant') void loadPayments()
  }, [role, loadPayments])

  const bills = useMemo(
    () =>
      billContracts.flatMap(c => {
        if (failedBillIds.includes(c._id)) return []
        const real = paymentsByContract[c._id]
        return real && real.length > 0
          ? paymentsToBills(real, c)
          : contractToBills(c)
      }),
    [billContracts, paymentsByContract, failedBillIds]
  )

  const failedBillContracts = useMemo(
    () =>
      billContracts
        .filter(c => failedBillIds.includes(c._id))
        .map(c => ({ id: c._id, name: contractName(c) })),
    [billContracts, failedBillIds]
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

  const handleRoleChange = useCallback(
    (newRole: AppRole): void => {
      const resolved = resolveRole(newRole, user)
      if (resolved !== newRole) {
        Alert.alert('Không có quyền', 'Tài khoản của bạn không có vai trò này.')
      }
      setRole(resolved)
    },
    [user, setRole]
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
    status,
    errorMessage,
    retry: loadData,
    contracts,
    activeContract,
    firstMonthPaid,
    blockchainLogs,
    bills,
    failedBillContracts,
    retryBills: loadPayments,
    hasPasskey,
    setHasPasskey,
    activeSessions,
    setActiveSessions,
    notifChannels,
    setNotifChannels,
    handleRoleChange,
    handleSignOut,
    handleToggleLogExpand,
    handleRevokeSession,
    handleToggleNotifChannel,
    handleEditProfile,
  }
}
