import React, { useState, useEffect, useCallback } from 'react'
import {
  Alert,
  Pressable,
  Text,
  View,
  TextInput,
  ActivityIndicator,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { apiClient } from '@/shared/api/api-client'
import { formatDateTime } from '@/shared/lib/format'
import type { ActiveSession, NotificationChannels } from './types'

export type { ActiveSession, NotificationChannels }

export interface TabSecurityProps {
  hasPasskey?: boolean
  setHasPasskey?: (val: boolean) => void
  activeSessions?: ActiveSession[]
  setActiveSessions?: React.Dispatch<React.SetStateAction<ActiveSession[]>>
  notifChannels?: NotificationChannels
  setNotifChannels?: (val: NotificationChannels) => void
  onRevokeSession?: (sessionId: string) => Promise<void>
  onToggleNotifChannel?: (channel: 'email' | 'push') => Promise<void>
}

export function TabSecurity({
  activeSessions: initialSessions,
  setActiveSessions: setParentSessions,
  notifChannels: initialNotif,
  setNotifChannels: setParentNotif,
  onRevokeSession,
  onToggleNotifChannel,
}: TabSecurityProps): React.ReactElement {
  // Session State
  const [sessions, setSessions] = useState<ActiveSession[]>(
    initialSessions ?? []
  )
  const [isLoadingSessions, setIsLoadingSessions] = useState(false)

  // Notification Preferences State
  const [notif, setNotif] = useState<NotificationChannels>(
    initialNotif ?? { email: true, push: true }
  )

  // 2FA State
  const [is2faEnabled, setIs2faEnabled] = useState(false)
  const [isSettingUp, setIsSettingUp] = useState(false)
  const [setupStep, setSetupStep] = useState(1) // 1: Key & URI, 2: OTP input, 3: Backup codes
  const [otpCode, setOtpCode] = useState('')
  const [secret, setSecret] = useState('')
  const [otpauthUrl, setOtpauthUrl] = useState('')
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [isLoading2fa, setIsLoading2fa] = useState(false)

  const fetchSessions = useCallback(async () => {
    setIsLoadingSessions(true)
    try {
      const resp = await apiClient.get<{ items: ActiveSession[] }>(
        '/users/me/sessions'
      )
      if (resp && Array.isArray(resp.items)) {
        setSessions(resp.items)
        setParentSessions?.(resp.items)
      }
    } catch {
      // Keep existing sessions if API is unavailable
    } finally {
      setIsLoadingSessions(false)
    }
  }, [setParentSessions])

  const fetchNotifPreferences = useCallback(async () => {
    try {
      const resp = await apiClient.get<{ email: boolean; push: boolean }>(
        '/users/me/notification-preferences'
      )
      if (resp) {
        setNotif(resp)
        setParentNotif?.(resp)
      }
    } catch {
      // Use defaults
    }
  }, [setParentNotif])

  const fetch2faStatus = useCallback(async () => {
    try {
      const resp = await apiClient.get<{ twoFactorEnabled?: boolean }>(
        '/users/me'
      )
      if (resp && typeof resp.twoFactorEnabled === 'boolean') {
        setIs2faEnabled(resp.twoFactorEnabled)
      }
    } catch {
      // Keep existing status
    }
  }, [])

  useEffect(() => {
    void fetchSessions()
    void fetchNotifPreferences()
    void fetch2faStatus()
  }, [fetchSessions, fetchNotifPreferences, fetch2faStatus])

  const handleRevokeSession = async (sessionId: string): Promise<void> => {
    if (onRevokeSession) {
      await onRevokeSession(sessionId)
      setSessions(prev => prev.filter(x => x.id !== sessionId))
      return
    }

    try {
      await apiClient.delete(`/users/me/sessions/${sessionId}`)
      setSessions(prev => prev.filter(x => x.id !== sessionId))
      setParentSessions?.(prev => prev.filter(x => x.id !== sessionId))
      Alert.alert('Thành công', 'Đã đăng xuất phiên thiết bị từ xa.')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể thu hồi phiên'
      Alert.alert('Lỗi', msg)
    }
  }

  const handleToggleChannel = async (
    channel: 'email' | 'push'
  ): Promise<void> => {
    const previous = { ...notif }
    const updated = { ...notif, [channel]: !notif[channel] }
    setNotif(updated)
    setParentNotif?.(updated)

    if (onToggleNotifChannel) {
      try {
        await onToggleNotifChannel(channel)
      } catch {
        setNotif(previous)
        setParentNotif?.(previous)
        Alert.alert('Lỗi', 'Không thể lưu cài đặt thông báo. Đã hoàn tác.')
      }
      return
    }

    try {
      await apiClient.put('/users/me/notification-preferences', {
        email: updated.email,
        push: updated.push,
      })
    } catch {
      setNotif(previous)
      setParentNotif?.(previous)
      Alert.alert('Lỗi', 'Không thể lưu cài đặt thông báo. Đã hoàn tác.')
    }
  }

  const handleStartSetup = async (): Promise<void> => {
    setIsLoading2fa(true)
    try {
      let resp: { secret: string; otpauthUrl: string }
      try {
        resp = await apiClient.post<{ secret: string; otpauthUrl: string }>(
          '/two-factor/generate',
          {}
        )
      } catch {
        resp = await apiClient.post<{ secret: string; otpauthUrl: string }>(
          '/auth/2fa/generate',
          {}
        )
      }
      setSecret(resp.secret)
      setOtpauthUrl(resp.otpauthUrl)
      setIsSettingUp(true)
      setSetupStep(1)
      setOtpCode('')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tạo khóa 2FA'
      Alert.alert('Lỗi', msg)
    } finally {
      setIsLoading2fa(false)
    }
  }

  const handleVerifySetup = async (): Promise<void> => {
    if (otpCode.length !== 6) {
      Alert.alert('Lỗi', 'Vui lòng nhập mã OTP 6 chữ số.')
      return
    }
    setIsLoading2fa(true)
    try {
      const resp = await apiClient.post<{
        success: boolean
        message: string
        backupCodes?: string[]
      }>('/two-factor/enable', { token: otpCode })
      if (resp.backupCodes && resp.backupCodes.length > 0) {
        setBackupCodes(resp.backupCodes)
        setSetupStep(3)
      } else {
        setIs2faEnabled(true)
        setIsSettingUp(false)
        Alert.alert(
          'Thành công',
          'Đã kích hoạt xác thực 2 lớp (2FA) thành công!'
        )
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Mã xác thực không hợp lệ'
      Alert.alert('Lỗi', msg)
    } finally {
      setIsLoading2fa(false)
    }
  }

  const handleCompleteSetup = (): void => {
    setIs2faEnabled(true)
    setIsSettingUp(false)
    Alert.alert('Thành công', 'Đã kích hoạt xác thực 2 lớp (2FA) thành công!')
  }

  const handleDisable2fa = (): void => {
    Alert.alert('Xác nhận', 'Bạn có chắc chắn muốn tắt xác thực 2 lớp?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Tắt 2FA',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.post('/two-factor/disable', {})
            setIs2faEnabled(false)
            Alert.alert('Thành công', 'Đã tắt xác thực 2 lớp.')
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Không thể tắt 2FA'
            Alert.alert('Lỗi', msg)
          }
        },
      },
    ])
  }

  return (
    <View className="gap-4">
      {/* 2FA Configuration */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-2.5">
        <Text className="font-display font-bold text-xs text-fg">
          Xác thực 2 lớp (2FA)
        </Text>
        <Text className="text-[10px] text-muted leading-4">
          Bảo vệ tài khoản bằng mật khẩu lớp thứ hai dùng một lần từ ứng dụng
          xác thực (Google Authenticator/Authy).
        </Text>

        {is2faEnabled ? (
          <View className="gap-2">
            <View className="flex-row items-center gap-1.5 mt-1 bg-success-soft border border-success/20 p-2 rounded-lg">
              <Ionicons name="checkmark-circle" size={14} color="#6B8E4E" />
              <Text className="font-bold text-[9px] text-success">
                Tính năng xác thực 2 lớp (TOTP) đang được bật.
              </Text>
            </View>
            <Pressable
              onPress={handleDisable2fa}
              className="border border-danger/30 rounded-xl py-2 items-center active:opacity-90 mt-1"
            >
              <Text className="font-bold text-xs text-danger">
                Tắt xác thực 2FA
              </Text>
            </Pressable>
          </View>
        ) : !isSettingUp ? (
          <Pressable
            onPress={handleStartSetup}
            disabled={isLoading2fa}
            className="bg-primary rounded-xl py-2 items-center active:opacity-90 mt-1 flex-row justify-center gap-1.5"
          >
            {isLoading2fa ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : null}
            <Text className="font-bold text-xs text-white">
              Bật xác thực 2FA
            </Text>
          </Pressable>
        ) : (
          <View className="border border-border/80 p-3.5 rounded-xl bg-surface/30 gap-3.5">
            {setupStep === 1 && (
              <View className="gap-2.5">
                <Text className="font-bold text-[11px] text-fg">
                  1. Khóa thiết lập 2FA
                </Text>
                <Text className="text-[9px] text-muted leading-4">
                  Nhập mã khóa bí mật vào ứng dụng xác thực (Google
                  Authenticator, Authy):
                </Text>
                <View className="items-center bg-white p-3 rounded-lg border border-border gap-2">
                  <Text
                    selectable
                    className="font-mono text-sm font-bold text-primary select-all"
                  >
                    {secret}
                  </Text>
                  {otpauthUrl ? (
                    <Text
                      selectable
                      className="font-mono text-[8px] text-muted text-center break-all"
                    >
                      {otpauthUrl}
                    </Text>
                  ) : null}
                </View>
                <Pressable
                  onPress={() => setSetupStep(2)}
                  className="bg-primary rounded-xl py-2 items-center mt-1.5"
                >
                  <Text className="font-bold text-xs text-white">Tiếp tục</Text>
                </Pressable>
              </View>
            )}

            {setupStep === 2 && (
              <View className="gap-2.5">
                <Text className="font-bold text-[11px] text-fg">
                  2. Xác thực liên kết
                </Text>
                <Text className="text-[9px] text-muted">
                  Nhập mã OTP 6 chữ số đang hiển thị trên ứng dụng xác thực của
                  bạn.
                </Text>
                <TextInput
                  placeholder="000000"
                  maxLength={6}
                  keyboardType="number-pad"
                  value={otpCode}
                  onChangeText={setOtpCode}
                  className="bg-white border border-border rounded-xl p-2.5 text-center text-sm font-bold tracking-[0.2em] text-fg"
                />
                <View className="flex-row gap-2 mt-1.5">
                  <Pressable
                    onPress={() => setSetupStep(1)}
                    className="flex-1 border border-border rounded-xl py-1.5 items-center"
                  >
                    <Text className="font-bold text-[10px] text-muted">
                      Quay lại
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={handleVerifySetup}
                    disabled={isLoading2fa}
                    className="flex-1 bg-primary rounded-xl py-1.5 items-center"
                  >
                    <Text className="font-bold text-[10px] text-white">
                      Xác minh
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {setupStep === 3 && (
              <View className="gap-2.5">
                <Text className="font-bold text-[11px] text-success">
                  ✓ 3. Mã phục hồi dự phòng
                </Text>
                <Text className="text-[9px] text-muted leading-4">
                  Lưu các mã này ở nơi an toàn để đăng nhập khi bạn mất thiết bị
                  xác thực:
                </Text>
                <View className="bg-surface border border-border p-2 rounded-xl gap-1">
                  {backupCodes.map((code, idx) => (
                    <Text
                      key={idx}
                      selectable
                      className="font-mono text-[9px] text-fg font-semibold"
                    >
                      {idx + 1}. {code}
                    </Text>
                  ))}
                </View>
                <Pressable
                  onPress={handleCompleteSetup}
                  className="bg-primary rounded-xl py-2 items-center mt-1"
                >
                  <Text className="font-bold text-xs text-white">
                    Hoàn thành
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Active Sessions */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-3">
        <View className="flex-row justify-between items-center">
          <Text className="font-display font-bold text-sm text-fg">
            Thiết bị & Phiên hoạt động
          </Text>
          {isLoadingSessions ? (
            <ActivityIndicator size="small" color="#C65A3A" />
          ) : null}
        </View>

        <View className="gap-2.5">
          {sessions.length === 0 ? (
            <View className="py-4 border border-dashed border-border rounded-xl items-center justify-center p-3">
              <Text className="text-xs text-muted">
                Không có phiên đăng nhập nào khác
              </Text>
            </View>
          ) : (
            sessions.map(s => {
              const label =
                s.deviceLabel || s.device || 'Thiết bị không xác định'
              const ip = s.ipMasked || s.ip || '—'
              const isCurrent = Boolean(
                s.isCurrent || s.lastActive === 'Đang hoạt động'
              )
              const lastActive = s.lastActiveAt
                ? formatDateTime(s.lastActiveAt)
                : s.lastActive || '—'

              return (
                <View
                  key={s.id}
                  className="flex-row justify-between items-center border border-border/60 p-3 rounded-xl bg-surface/50"
                >
                  <View className="flex-1 pr-2">
                    <Text className="font-semibold text-xs text-fg">
                      {label}
                    </Text>
                    <Text className="text-[11px] text-muted mt-0.5">
                      IP: {ip}
                    </Text>
                  </View>
                  <View className="items-end gap-1.5">
                    {isCurrent ? (
                      <View className="bg-success-soft px-2 py-0.5 rounded-md border border-success/20">
                        <Text className="text-[10px] font-bold text-success">
                          Thiết bị hiện tại
                        </Text>
                      </View>
                    ) : (
                      <>
                        <Text className="text-[10px] text-muted">
                          {lastActive}
                        </Text>
                        <Pressable
                          accessibilityRole="button"
                          hitSlop={4}
                          onPress={() => handleRevokeSession(s.id)}
                          className="px-2.5 py-1 bg-danger-soft rounded-md min-h-[28px] justify-center active:opacity-80"
                        >
                          <Text className="text-[11px] text-danger font-bold uppercase">
                            Đăng xuất
                          </Text>
                        </Pressable>
                      </>
                    )}
                  </View>
                </View>
              )
            })
          )}
        </View>
      </View>

      {/* Notification Toggles - Only Email & Push per spec */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-3">
        <Text className="font-display font-bold text-sm text-fg">
          Tùy chọn nhận thông báo
        </Text>

        <View className="gap-3">
          <View className="flex-row justify-between items-center py-1">
            <View className="flex-1 pr-2">
              <Text className="font-semibold text-xs text-fg">
                Thông báo qua Email
              </Text>
              <Text className="text-[11px] text-muted mt-0.5">
                Nhận tin về hợp đồng, hóa đơn và lịch hẹn qua email
              </Text>
            </View>
            <Pressable
              accessibilityRole="switch"
              accessibilityLabel="Bật tắt thông báo email"
              hitSlop={8}
              onPress={() => handleToggleChannel('email')}
              className={`h-6 w-10 rounded-full p-0.5 justify-center ${notif.email ? 'bg-primary items-end' : 'bg-border items-start'}`}
            >
              <View className="h-5 w-5 bg-white rounded-full shadow-sm" />
            </Pressable>
          </View>

          <View className="flex-row justify-between items-center py-1">
            <View className="flex-1 pr-2">
              <Text className="font-semibold text-xs text-fg">
                Thông báo đẩy trên thiết bị (Push)
              </Text>
              <Text className="text-[11px] text-muted mt-0.5">
                Nhận thông báo tức thời khi có biến động giao dịch
              </Text>
            </View>
            <Pressable
              accessibilityRole="switch"
              accessibilityLabel="Bật tắt thông báo push"
              hitSlop={8}
              onPress={() => handleToggleChannel('push')}
              className={`h-6 w-10 rounded-full p-0.5 justify-center ${notif.push ? 'bg-primary items-end' : 'bg-border items-start'}`}
            >
              <View className="h-5 w-5 bg-white rounded-full shadow-sm" />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  )
}
