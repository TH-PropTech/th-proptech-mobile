import { Ionicons } from '@expo/vector-icons'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { formatSmartCaCountdown } from './smartca-sign-state'
import { useSmartCaSigning } from './use-smartca-signing'

export interface SmartCaV2SignSheetProps {
  contractId: string
  visible: boolean
  onClose: () => void
  onSigned?: () => void
}

const TERMINAL_MESSAGES = {
  rejected: 'Giao dịch đã bị từ chối trong app VNPT SmartCA.',
  expired: 'Giao dịch đã hết hạn. Hãy gửi yêu cầu ký mới.',
  cancelled: 'Giao dịch đã được hủy.',
} as const

export function SmartCaV2SignSheet({
  contractId,
  visible,
  onClose,
  onSigned,
}: SmartCaV2SignSheetProps): React.ReactElement | null {
  const signing = useSmartCaSigning(contractId, visible, onSigned)
  if (!visible) return null

  const { session, certificates, error } = signing
  const terminalMessage =
    session &&
    (session.status === 'rejected' ||
      session.status === 'expired' ||
      session.status === 'cancelled')
      ? TERMINAL_MESSAGES[session.status]
      : null

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <Text className="text-base font-bold text-fg">Ký SmartCA</Text>

      {signing.isWaitingForApproval && session ? (
        <View className="gap-2 rounded-xl border border-primary/30 bg-primary-soft p-3">
          <View className="flex-row items-center gap-2">
            <Ionicons name="phone-portrait-outline" size={18} />
            <Text className="flex-1 text-sm font-bold text-fg">
              Mở app VNPT SmartCA để duyệt
            </Text>
          </View>
          <Text className="text-xs text-muted">
            Kiểm tra mã giao dịch trong app trùng với mã bên dưới rồi duyệt. Kết
            quả sẽ tự cập nhật, bạn không cần nhập mật khẩu hay OTP SmartCA ở
            đây.
          </Text>
          {session.documentId ? (
            <Text className="text-xs font-semibold text-fg">
              Mã giao dịch: {session.documentId}
            </Text>
          ) : null}
          <Text className="text-xs text-muted">
            Còn lại: {formatSmartCaCountdown(signing.remainingMs)}
          </Text>
          <Pressable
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
        </View>
      ) : session?.status === 'signed' ? (
        <View className="flex-row items-center gap-2">
          <Ionicons name="checkmark-circle-outline" size={18} />
          <Text className="text-xs font-bold text-success">
            Đã ký thành công.
          </Text>
        </View>
      ) : (
        <>
          {terminalMessage ? (
            <Text className="text-xs text-warning">{terminalMessage}</Text>
          ) : null}
          {signing.loadingCertificates ? (
            <ActivityIndicator />
          ) : certificates && certificates.length > 0 ? (
            <View className="gap-2">
              {certificates.map(certificate => (
                <Pressable
                  key={certificate.serialNumber}
                  onPress={() =>
                    signing.setCertificateSerial(certificate.serialNumber)
                  }
                  className={`rounded-xl border p-3 ${
                    signing.certificateSerial === certificate.serialNumber
                      ? 'border-primary bg-primary-soft'
                      : 'border-border'
                  }`}
                >
                  <Text className="text-xs font-semibold text-fg">
                    {certificate.serialNumber}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : certificates ? (
            <Text className="text-xs text-muted">
              Không có chứng thư SmartCA hợp lệ.
            </Text>
          ) : null}
          {certificates === null && !signing.loadingCertificates ? (
            <Pressable onPress={() => void signing.loadCertificates()}>
              <Text className="text-center text-xs font-bold text-primary">
                Tải lại chứng thư
              </Text>
            </Pressable>
          ) : null}
          <Pressable
            disabled={signing.submitting || !signing.certificateSerial}
            onPress={() => {
              signing.reset()
              void signing.submit()
            }}
            className="rounded-xl bg-primary p-3 disabled:opacity-50"
          >
            {signing.submitting ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-center text-xs font-bold text-white">
                {terminalMessage ? 'Thử lại' : 'Gửi yêu cầu ký'}
              </Text>
            )}
          </Pressable>
        </>
      )}

      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      <Pressable onPress={onClose}>
        <Text className="text-center text-xs text-muted">Đóng</Text>
      </Pressable>
    </View>
  )
}
