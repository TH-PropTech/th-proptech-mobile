import React from 'react'
import { Alert, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export interface ActiveSession {
  id: string
  device: string
  ip: string
  location: string
  lastActive: string
}

export interface NotificationChannels {
  email: boolean
  sms: boolean
  telegram: boolean
  zalo: boolean
  push: boolean
}

export interface TabSecurityProps {
  hasPasskey: boolean
  setHasPasskey: (val: boolean) => void
  activeSessions: ActiveSession[]
  setActiveSessions: React.Dispatch<React.SetStateAction<ActiveSession[]>>
  notifChannels: NotificationChannels
  setNotifChannels: (val: NotificationChannels) => void
}

export function TabSecurity({
  hasPasskey,
  setHasPasskey,
  activeSessions,
  setActiveSessions,
  notifChannels,
  setNotifChannels,
}: TabSecurityProps): React.ReactElement {
  const handleRegisterPasskey = (): void => {
    setHasPasskey(true)
    Alert.alert('Thành công', 'Đăng ký Passkeys vân tay/khuôn mặt thành công!')
  }

  const handleRevokeSession = (sessionId: string): void => {
    setActiveSessions(prev => prev.filter(x => x.id !== sessionId))
    Alert.alert('Bảo mật', 'Đã thu hồi phiên kết nối từ xa.')
  }

  return (
    <View className="gap-4">
      {/* Passkeys */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-2.5">
        <Text className="font-display font-bold text-xs text-fg">
          Xác thực bằng Passkeys
        </Text>
        <Text className="text-[10px] text-muted leading-4">
          Đăng nhập và ký giao dịch sinh trắc học (vân tay, khuôn mặt) an toàn
          cao.
        </Text>
        {hasPasskey ? (
          <View className="flex-row items-center gap-1.5 mt-1 bg-success-soft border border-success/20 p-2 rounded-lg">
            <Ionicons name="checkmark-circle" size={14} color="#6B8E4E" />
            <Text className="font-bold text-[9px] text-success">
              Thiết bị hiện tại đã được đăng ký.
            </Text>
          </View>
        ) : (
          <Pressable
            onPress={handleRegisterPasskey}
            className="bg-primary rounded-xl py-2 items-center active:opacity-90 mt-1"
          >
            <Text className="font-bold text-xs text-white">
              Đăng ký thiết bị hiện tại
            </Text>
          </Pressable>
        )}
      </View>

      {/* Active Sessions */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-3">
        <Text className="font-display font-bold text-xs text-fg">
          Thiết bị & Phiên hoạt động
        </Text>

        <View className="gap-2.5">
          {activeSessions.map(s => (
            <View
              key={s.id}
              className="flex-row justify-between items-center border border-border/60 p-2.5 rounded-xl bg-surface/50"
            >
              <View className="flex-1 pr-2">
                <Text className="font-semibold text-xs text-fg">
                  {s.device}
                </Text>
                <Text className="text-[9px] text-muted mt-0.5">
                  IP: {s.ip} • {s.location}
                </Text>
              </View>
              <View className="items-end gap-1">
                <Text className="text-[8px] text-muted">{s.lastActive}</Text>
                {s.lastActive !== 'Đang hoạt động' && (
                  <Pressable onPress={() => handleRevokeSession(s.id)}>
                    <Text className="text-[9px] text-danger font-bold uppercase">
                      Revoke
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Notification Toggles */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-3">
        <Text className="font-display font-bold text-xs text-fg">
          Thông báo biến động đa kênh
        </Text>

        <View className="gap-2">
          <View className="flex-row justify-between items-center py-1">
            <Text className="font-semibold text-xs text-fg">
              Thông báo qua Email
            </Text>
            <Pressable
              onPress={() =>
                setNotifChannels({
                  ...notifChannels,
                  email: !notifChannels.email,
                })
              }
              className={`h-5 w-9 rounded-full p-0.5 ${notifChannels.email ? 'bg-primary items-end' : 'bg-border items-start'}`}
            >
              <View className="h-4 w-4 bg-white rounded-full shadow-sm" />
            </Pressable>
          </View>

          <View className="flex-row justify-between items-center py-1">
            <Text className="font-semibold text-xs text-fg">
              Thông báo qua SMS
            </Text>
            <Pressable
              onPress={() =>
                setNotifChannels({
                  ...notifChannels,
                  sms: !notifChannels.sms,
                })
              }
              className={`h-5 w-9 rounded-full p-0.5 ${notifChannels.sms ? 'bg-primary items-end' : 'bg-border items-start'}`}
            >
              <View className="h-4 w-4 bg-white rounded-full shadow-sm" />
            </Pressable>
          </View>

          <View className="flex-row justify-between items-center py-1">
            <Text className="font-semibold text-xs text-fg">
              Kênh Telegram Bot
            </Text>
            <Pressable
              onPress={() =>
                setNotifChannels({
                  ...notifChannels,
                  telegram: !notifChannels.telegram,
                })
              }
              className={`h-5 w-9 rounded-full p-0.5 ${notifChannels.telegram ? 'bg-primary items-end' : 'bg-border items-start'}`}
            >
              <View className="h-4 w-4 bg-white rounded-full shadow-sm" />
            </Pressable>
          </View>

          <View className="flex-row justify-between items-center py-1">
            <Text className="font-semibold text-xs text-fg">Kênh Zalo OA</Text>
            <Pressable
              onPress={() =>
                setNotifChannels({
                  ...notifChannels,
                  zalo: !notifChannels.zalo,
                })
              }
              className={`h-5 w-9 rounded-full p-0.5 ${notifChannels.zalo ? 'bg-primary items-end' : 'bg-border items-start'}`}
            >
              <View className="h-4 w-4 bg-white rounded-full shadow-sm" />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  )
}
