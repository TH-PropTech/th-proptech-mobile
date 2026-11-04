import { useEffect, useRef } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import { describeCertificate } from '../lib/smartca-certificate-label'
import type { SmartCaNativeResult } from '../smartca/smartca-native-adapter'
import { formatSmartCaCountdown } from './smartca-sign-state'
import { useSmartCaSigning } from './use-smartca-signing'

export interface SmartCaSignSheetProps {
  contractId: string
  visible: boolean
  disabled?: boolean
  onClose: () => void
  onSigned?: () => void
  /** Called with the reason when the signing session is rejected, expired or cancelled. */
  onFailed?: (reason: string) => void
}

const TERMINAL_MESSAGES = {
  rejected: 'Bạn đã từ chối giao dịch trong VNPT SmartCA.',
  expired: 'Giao dịch đã hết hạn. Hãy bắt đầu giao dịch ký mới.',
  cancelled: 'Giao dịch đã được hủy.',
} as const

function nativeGuidance(result: SmartCaNativeResult | null): string | null {
  if (!result) return null
  switch (result.kind) {
    case 'approved':
      return 'VNPT SmartCA đã trả kết quả. Hệ thống đang xác minh chữ ký.'
    case 'rejected':
      return 'Bạn đã từ chối trong VNPT SmartCA. Hệ thống đang đối soát.'
    case 'expired':
      return 'VNPT SmartCA báo giao dịch đã hết hạn.'
    case 'transaction_invalid':
      return 'Giao dịch không còn ở trạng thái chờ ký.'
    case 'provider_error':
      return 'VNPT SmartCA chưa xử lý được giao dịch. Bạn có thể kiểm tra lại.'
    case 'cancelled':
    case 'invalid_payload':
      return 'Bạn chưa hoàn tất thao tác trong VNPT SmartCA.'
    case 'unavailable':
      return result.reason === 'not_installed'
        ? 'Hãy cài ứng dụng VNPT SmartCA, sau đó thử mở lại.'
        : 'Bản Expo Go không hỗ trợ SmartCA. Hãy dùng development build.'
  }
}

export function SmartCaSignSheet({
  contractId,
  visible,
  disabled = false,
  onClose,
  onSigned,
  onFailed,
}: SmartCaSignSheetProps): React.ReactElement | null {
  const signing = useSmartCaSigning(contractId, visible, onSigned)

  const onFailedRef = useRef(onFailed)
  useEffect(() => {
    onFailedRef.current = onFailed
  }, [onFailed])
  const status = signing.session?.status
  const failureReason =
    status === 'rejected' || status === 'expired' || status === 'cancelled'
      ? TERMINAL_MESSAGES[status]
      : null
  useEffect(() => {
    if (failureReason) onFailedRef.current?.(failureReason)
  }, [failureReason])

  if (!visible) return null

  const { certificates, error, nativeResult, session } = signing
  const terminalMessage =
    session &&
    (session.status === 'rejected' ||
      session.status === 'expired' ||
      session.status === 'cancelled')
      ? TERMINAL_MESSAGES[session.status]
      : null
  const feedback = nativeGuidance(nativeResult)

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-center gap-2">
        <Ionicons name="shield-checkmark-outline" size={18} />
        <Text className="text-base font-bold text-fg">Ký VNPT SmartCA</Text>
      </View>

      {signing.isWaitingForApproval && session ? (
        <View className="gap-3 rounded-xl border border-primary bg-primary-soft p-3">
          <View className="flex-row items-center gap-2">
            <Ionicons name="phone-portrait-outline" size={18} />
            <Text className="flex-1 text-sm font-bold text-fg">
              Mở VNPT SmartCA để duyệt giao dịch
            </Text>
          </View>
          <Text className="text-xs text-muted">
            Đối chiếu mã tài liệu dưới đây với màn xác nhận trong SmartCA. Mật
            khẩu và OTP chỉ nhập trong ứng dụng VNPT SmartCA.
          </Text>
          {session.documentId ? (
            <Text className="text-xs font-semibold text-fg">
              Mã tài liệu: {session.documentId}
            </Text>
          ) : (
            <Text className="text-xs text-warning">
              Phiên chưa có mã tài liệu để đối chiếu.
            </Text>
          )}
          <Text className="text-xs text-muted">
            Còn lại: {formatSmartCaCountdown(signing.remainingMs)}
          </Text>
          {signing.verifying ? (
            <View className="flex-row items-center gap-2">
              <ActivityIndicator />
              <Text className="text-xs font-semibold text-info">
                Đang xác minh chữ ký…
              </Text>
            </View>
          ) : null}
          {feedback ? (
            <Text className="text-xs text-muted">{feedback}</Text>
          ) : null}
          <Pressable
            accessibilityLabel="Mở VNPT SmartCA"
            onPress={() => void signing.openSmartCa()}
            className="rounded-xl bg-primary p-3"
          >
            <Text className="text-center text-xs font-bold text-primary-foreground">
              Mở VNPT SmartCA
            </Text>
          </Pressable>
          <Pressable
            accessibilityLabel="Tôi đã ký – Kiểm tra kết quả"
            disabled={signing.checking}
            onPress={() => void signing.checkStatus()}
            className="rounded-xl border border-border p-3 disabled:opacity-50"
          >
            {signing.checking ? (
              <ActivityIndicator />
            ) : (
              <Text className="text-center text-xs font-bold text-fg">
                Tôi đã ký – Kiểm tra kết quả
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
        </View>
      ) : session?.status === 'signed' ? (
        <View className="flex-row items-center gap-2">
          <Ionicons name="checkmark-circle-outline" size={18} />
          <Text className="text-xs font-bold text-success">
            Đã ký thành công.
          </Text>
        </View>
      ) : (
        <View className="gap-3">
          {terminalMessage ? (
            <Text className="text-xs text-warning">{terminalMessage}</Text>
          ) : null}
          {signing.loadingCertificates ? (
            <View
              accessibilityRole="progressbar"
              className="items-center gap-2"
            >
              <ActivityIndicator />
              <Text className="text-xs text-muted">Đang tải chứng thư…</Text>
            </View>
          ) : certificates && certificates.length > 0 ? (
            <View className="gap-2">
              {certificates.map(certificate => {
                const label = describeCertificate(certificate)
                const selected =
                  signing.certificateSerial === certificate.serialNumber
                return (
                  <Pressable
                    key={certificate.serialNumber}
                    accessibilityLabel={`Chọn chứng thư ${label.title}`}
                    accessibilityState={{ selected }}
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
          ) : certificates ? (
            <Text className="text-xs text-muted">
              Không có chứng thư SmartCA hợp lệ.
            </Text>
          ) : null}
          {signing.certificateProblem ? (
            <Text accessibilityRole="alert" className="text-xs text-danger">
              {signing.certificateProblem}
            </Text>
          ) : null}
          {certificates === null || certificates.length === 0 ? (
            <Pressable
              accessibilityLabel="Tải lại chứng thư SmartCA"
              onPress={() => void signing.loadCertificates()}
              className="rounded-xl border border-border p-3"
            >
              <Text className="text-center text-xs font-bold text-primary">
                Tải lại chứng thư
              </Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityLabel={
              terminalMessage ? 'Thử ký lại' : 'Ký bằng VNPT SmartCA'
            }
            disabled={
              disabled ||
              signing.submitting ||
              !signing.certificateSerial ||
              Boolean(signing.certificateProblem)
            }
            onPress={() => {
              signing.reset()
              void signing.submit()
            }}
            className="rounded-xl bg-primary p-3 disabled:opacity-50"
          >
            {signing.submitting ? (
              <ActivityIndicator />
            ) : (
              <Text className="text-center text-xs font-bold text-primary-foreground">
                {terminalMessage ? 'Thử ký lại' : 'Ký bằng VNPT SmartCA'}
              </Text>
            )}
          </Pressable>
        </View>
      )}

      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      <Pressable accessibilityLabel="Đóng ký SmartCA" onPress={onClose}>
        <Text className="text-center text-xs text-muted">Đóng</Text>
      </Pressable>
    </View>
  )
}
