import { useEffect, useRef } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import { TextField } from '@/shared/ui/text-field'
import { describeCertificate } from '../lib/smartca-certificate-label'
import { useSmartCaV2Signing } from './use-smartca-v2-signing'

export interface SmartCaV2SignSheetProps {
  contractId: string
  visible: boolean
  disabled?: boolean
  onClose: () => void
  onSigned?: () => void
  /** Called with the reason when a signing attempt does not succeed. */
  onFailed?: (reason: string) => void
}

const TERMINAL_MESSAGES = {
  rejected: 'Giao dịch ký VNPT SmartCA bị từ chối.',
  expired: 'Giao dịch đã hết hạn. Hãy bắt đầu giao dịch ký mới.',
  cancelled: 'Giao dịch đã được hủy.',
} as const

const STEPS = [
  {
    icon: 'phone-portrait-outline' as const,
    text: 'Mở app VNPT SmartCA trên điện thoại, đăng nhập tài khoản đã đăng ký.',
  },
  {
    icon: 'key-outline' as const,
    text: 'Lấy mã OTP 6 số hiện trên app (hoặc trong ứng dụng sinh OTP đã liên kết).',
  },
  {
    icon: 'lock-closed-outline' as const,
    text: 'Nhập mật khẩu SmartCA và mã OTP vừa lấy vào ô bên dưới rồi gửi yêu cầu ký.',
  },
]

/**
 * Luồng ký VNPT SmartCA v2: người dùng tự nhập mật khẩu tài khoản SmartCA và
 * mã OTP lấy từ app VNPT SmartCA (hoặc ứng dụng sinh OTP đã liên kết), không
 * cần mở app ngoài để duyệt như v1.
 */
export function SmartCaV2SignSheet({
  contractId,
  visible,
  disabled = false,
  onClose,
  onSigned,
  onFailed,
}: SmartCaV2SignSheetProps): React.ReactElement | null {
  const signing = useSmartCaV2Signing(contractId, onSigned, visible)

  const onFailedRef = useRef(onFailed)
  useEffect(() => {
    onFailedRef.current = onFailed
  }, [onFailed])
  const status = signing.session?.status
  const failureReason =
    signing.error ??
    (status === 'rejected' || status === 'expired' || status === 'cancelled'
      ? TERMINAL_MESSAGES[status]
      : null)
  useEffect(() => {
    if (failureReason) onFailedRef.current?.(failureReason)
  }, [failureReason])

  if (!visible) return null

  const { session, error } = signing
  const terminalMessage =
    session &&
    (session.status === 'rejected' ||
      session.status === 'expired' ||
      session.status === 'cancelled')
      ? TERMINAL_MESSAGES[session.status]
      : null
  const isSigned = session?.status === 'signed'
  const isPending = session?.status === 'pending'

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-center gap-2">
        <Ionicons name="key-outline" size={18} />
        <Text className="text-base font-bold text-fg">
          Ký VNPT SmartCA (mật khẩu + OTP)
        </Text>
      </View>

      {isSigned ? (
        <View className="flex-row items-center gap-2">
          <Ionicons name="checkmark-circle-outline" size={18} />
          <Text className="text-xs font-bold text-success">
            Đã ký thành công.
          </Text>
        </View>
      ) : (
        <View className="gap-3">
          <Text className="text-xs text-muted">
            Nhập mật khẩu và mã OTP lấy từ ứng dụng VNPT SmartCA trên điện
            thoại.
          </Text>
          <View className="gap-2">
            {STEPS.map((step, index) => (
              <View key={step.text} className="flex-row items-start gap-2">
                <View className="h-5 w-5 items-center justify-center rounded-full bg-primary-soft">
                  <Text className="text-[10px] font-bold text-primary">
                    {index + 1}
                  </Text>
                </View>
                <Ionicons
                  name={step.icon}
                  size={14}
                  color={themeColors.primary}
                />
                <Text className="flex-1 text-xs text-muted">{step.text}</Text>
              </View>
            ))}
          </View>
          {terminalMessage ? (
            <Text className="text-xs text-warning">{terminalMessage}</Text>
          ) : null}
          {signing.loadingCertificates ? (
            <View
              accessibilityRole="progressbar"
              className="flex-row items-center gap-2"
            >
              <ActivityIndicator />
              <Text className="text-xs text-muted">Đang tải chứng thư…</Text>
            </View>
          ) : signing.certificates && signing.certificates.length > 1 ? (
            <View className="gap-2">
              <Text className="text-xs font-semibold text-fg">
                Tài khoản có {signing.certificates.length} chứng thư số, chọn
                một chứng thư để ký:
              </Text>
              {signing.certificates.map(certificate => {
                const label = describeCertificate(certificate)
                const selected =
                  signing.certificateSerial === certificate.serialNumber
                return (
                  <Pressable
                    key={certificate.serialNumber}
                    accessibilityLabel={`Chọn chứng thư ${label.title}`}
                    accessibilityState={{ selected }}
                    disabled={disabled || signing.submitting}
                    onPress={() =>
                      signing.setCertificateSerial(certificate.serialNumber)
                    }
                    className={`flex-row items-center gap-3 rounded-xl border p-3 ${
                      selected
                        ? 'border-primary bg-primary-soft'
                        : 'border-border'
                    }`}
                  >
                    <Ionicons
                      name={selected ? 'radio-button-on' : 'radio-button-off'}
                      size={18}
                      color={themeColors.primary}
                    />
                    <View className="flex-1">
                      <Text className="text-xs font-semibold text-fg">
                        {label.title}
                      </Text>
                      {label.detail ? (
                        <Text className="text-[10px] text-muted">
                          {label.detail}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                )
              })}
            </View>
          ) : null}
          {signing.certificateProblem ? (
            <Text accessibilityRole="alert" className="text-xs text-danger">
              {signing.certificateProblem}
            </Text>
          ) : null}
          <TextField
            label="Mật khẩu SmartCA"
            value={signing.password}
            onChangeText={signing.setPassword}
            secureTextEntry
            autoComplete="current-password"
            editable={!disabled && !signing.submitting}
          />
          <TextField
            label="OTP SmartCA"
            value={signing.otp}
            onChangeText={signing.setOtp}
            keyboardType="number-pad"
            maxLength={16}
            editable={!disabled && !signing.submitting}
          />
          <Pressable
            accessibilityLabel="Gửi yêu cầu ký VNPT SmartCA"
            disabled={
              disabled ||
              signing.submitting ||
              !signing.password ||
              !signing.otp ||
              signing.needsCertificateChoice ||
              Boolean(signing.certificateProblem)
            }
            onPress={() => void signing.submit()}
            className="rounded-xl bg-primary p-3 disabled:opacity-50"
          >
            {signing.submitting ? (
              <ActivityIndicator />
            ) : (
              <Text className="text-center text-xs font-bold text-primary-foreground">
                Gửi yêu cầu ký VNPT SmartCA
              </Text>
            )}
          </Pressable>
          {isPending ? (
            <>
              <Pressable
                accessibilityLabel="Kiểm tra kết quả ký SmartCA"
                disabled={signing.checking}
                onPress={() => void signing.checkStatus()}
                className="rounded-xl border border-border p-3 disabled:opacity-50"
              >
                {signing.checking ? (
                  <ActivityIndicator />
                ) : (
                  <Text className="text-center text-xs font-bold text-fg">
                    Kiểm tra kết quả
                  </Text>
                )}
              </Pressable>
              <Pressable
                accessibilityLabel="Hủy giao dịch SmartCA"
                disabled={signing.cancelling}
                onPress={() => void signing.cancel()}
                className="rounded-xl border border-border p-3 disabled:opacity-50"
              >
                {signing.cancelling ? (
                  <ActivityIndicator />
                ) : (
                  <Text className="text-center text-xs font-bold text-fg">
                    Hủy giao dịch
                  </Text>
                )}
              </Pressable>
            </>
          ) : null}
        </View>
      )}

      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      <Pressable accessibilityLabel="Đóng ký SmartCA" onPress={onClose}>
        <Text className="text-center text-xs text-muted">Đóng</Text>
      </Pressable>
    </View>
  )
}
