import React from 'react'
import { Alert, Pressable, Text, View, Image, TextInput } from 'react-native'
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

  const [is2faEnabled, setIs2faEnabled] = React.useState(false)
  const [isSettingUp, setIsSettingUp] = React.useState(false)
  const [setupStep, setSetupStep] = React.useState(1) // 1: Info/QR, 2: OTP input, 3: Backup codes
  const [otpCode, setOtpCode] = React.useState('')
  const [backupCodes, setBackupCodes] = React.useState<string[]>([])

  const handleStartSetup = (): void => {
    setIsSettingUp(true)
    setSetupStep(1)
    setOtpCode('')
  }

  const handleVerifySetup = (): void => {
    if (otpCode.length !== 6) {
      Alert.alert('Lỗi', 'Vui lòng nhập mã OTP 6 chữ số.')
      return
    }
    // Generate dummy backup codes
    const codes = Array.from(
      { length: 10 },
      (_, i) =>
        `code-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`
    )
    setBackupCodes(codes)
    setSetupStep(3)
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
        onPress: (): void => {
          setIs2faEnabled(false)
          Alert.alert('Thành công', 'Đã tắt xác thực 2 lớp.')
        },
      },
    ])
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

      {/* 2FA Configuration */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-2.5">
        <Text className="font-display font-bold text-xs text-fg flex-row items-center gap-1">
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
            className="bg-primary rounded-xl py-2 items-center active:opacity-90 mt-1"
          >
            <Text className="font-bold text-xs text-white">
              Bật xác thực 2FA
            </Text>
          </Pressable>
        ) : (
          <View className="border border-border/80 p-3.5 rounded-xl bg-surface/30 gap-3.5">
            {setupStep === 1 && (
              <View className="gap-2.5">
                <Text className="font-bold text-[11px] text-fg">
                  1. Quét mã QR bảo mật
                </Text>
                <Text className="text-[9px] text-muted leading-4">
                  Quét mã QR dưới đây bằng ứng dụng Google Authenticator hoặc
                  Authy để nhận mã bảo mật.
                </Text>
                <View className="items-center bg-white p-2.5 rounded-lg border border-border align-middle self-center">
                  <Image
                    source={{
                      uri: 'https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=otpauth%3A%2F%2Ftotp%2FTH-PropTech%3Ademo%40th-proptech.vn%3Fsecret%3DJBSWY3DPEHPK3PXP%26issuer%3DTH-PropTech',
                    }}
                    style={{ width: 120, height: 120 }}
                  />
                </View>
                <View className="items-center gap-1">
                  <Text className="text-[8px] text-muted">
                    Hoặc nhập mã khóa thủ công:
                  </Text>
                  <Text className="font-mono text-xs font-bold text-primary bg-surface px-2 py-1 border border-border rounded-lg select-all">
                    JBSWY3DPEHPK3PXP
                  </Text>
                </View>
                <Pressable
                  onPress={() => setSetupStep(2)}
                  className="bg-primary rounded-xl py-1.5 items-center mt-1.5"
                >
                  <Text className="font-bold text-[10px] text-white">
                    Tiếp tục
                  </Text>
                </Pressable>
              </View>
            )}

            {setupStep === 2 && (
              <View className="gap-2.5">
                <Text className="font-bold text-[11px] text-fg">
                  2. Xác thực liên kết
                </Text>
                <Text className="text-[9px] text-muted">
                  Nhập mã OTP 6 chữ số đang hiển thị trên ứng dụng của bạn.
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
                  Lưu các mã này ở nơi an toàn. Mỗi mã chỉ dùng được một lần để
                  đăng nhập khi bạn mất điện thoại.
                </Text>
                <View className="bg-surface border border-border p-2 rounded-xl gap-1">
                  {backupCodes.slice(0, 5).map((code, idx) => (
                    <Text
                      key={idx}
                      className="font-mono text-[9px] text-fg font-semibold"
                    >
                      {idx + 1}. {code} • {idx + 6}. {backupCodes[idx + 5]}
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
