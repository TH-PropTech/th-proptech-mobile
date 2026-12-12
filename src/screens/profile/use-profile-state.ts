import { useState, useCallback, useEffect } from 'react'
import { Alert } from 'react-native'
import { router } from 'expo-router'
import type {
  ProfileTab,
  UseProfileStateResult,
  ActiveSession,
  NotificationChannels,
} from './types'
import { useApp } from '@/hooks/use-app'
import { resolveRole, type AppRole } from '@/domain/role'
import { apiClient } from '@/shared/api/api-client'

export function useProfileState(): UseProfileStateResult {
  const { user, role, setRole } = useApp()

  const [activeTab, setActiveTab] = useState<ProfileTab>('handbook')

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
    void loadSecuritySettings()
  }, [loadSecuritySettings])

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
    isKycVerified,
    retry: loadSecuritySettings,
    hasPasskey,
    setHasPasskey,
    activeSessions,
    setActiveSessions,
    notifChannels,
    setNotifChannels,
    handleRoleChange,
    handleSignOut,
    handleRevokeSession,
    handleToggleNotifChannel,
    handleEditProfile,
  }
}
