import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'
import { useState } from 'react'
import { Modal, Pressable, Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import { Button } from '@/shared/ui/button'

/** Mã lý do backend trả khi tài khoản đang xem chưa xác thực danh tính. */
export const KYC_NOT_VERIFIED_REASON = 'KYC_NOT_VERIFIED'

const KYC_ROUTE = '/profile/kyc' as Href

interface KycRequiredSheetProps {
  /** `signingEligibility.reasonCode` của người đang xem. */
  reasonCode: string | null | undefined
}

/**
 * Báo ngay khi vào hợp đồng mà tài khoản đang xem (chủ nhà hoặc khách thuê) chưa
 * xác thực eKYC, rồi đưa sang màn xác thực. Đóng thì không tự mở lại.
 */
export function KycRequiredSheet({
  reasonCode,
}: KycRequiredSheetProps): React.ReactElement | null {
  const [dismissed, setDismissed] = useState(false)
  if (reasonCode !== KYC_NOT_VERIFIED_REASON) return null

  const close = (): void => setDismissed(true)
  const verify = (): void => {
    setDismissed(true)
    router.push(KYC_ROUTE)
  }

  return (
    <Modal
      visible={!dismissed}
      animationType="slide"
      transparent
      onRequestClose={close}
    >
      <View className="flex-1 justify-end bg-black/50">
        <View className="gap-3 rounded-t-3xl bg-surface p-5">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1 flex-row items-center gap-2">
              <Ionicons
                name="shield-outline"
                size={22}
                color={themeColors.primary}
              />
              <Text className="flex-1 font-display text-base font-bold text-fg">
                Cần xác thực danh tính để ký
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng thông báo xác thực"
              onPress={close}
              className="h-11 w-11 items-center justify-center rounded-full bg-surface-muted"
            >
              <Ionicons name="close" size={22} color={themeColors.fg} />
            </Pressable>
          </View>
          <Text className="text-sm leading-5 text-muted">
            Tài khoản của bạn chưa hoàn tất định danh điện tử (eKYC). Hệ thống
            cần số CCCD đã được duyệt để cấp chứng thư số VNPT SmartCA và ký hợp
            đồng. Hoàn tất xác thực rồi quay lại để ký.
          </Text>
          <Button onPress={verify} accessibilityLabel="Xác thực ngay">
            Xác thực ngay
          </Button>
          <Button variant="secondary" onPress={close}>
            Để sau
          </Button>
        </View>
      </View>
    </Modal>
  )
}
