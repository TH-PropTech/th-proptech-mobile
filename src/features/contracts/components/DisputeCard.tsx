import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { themeColors } from '@/shared/config/theme'
import { Card } from '@/shared/ui/card'
import { EvidencePackageButton } from './EvidencePackageButton'

interface DisputeCardProps {
  contractId: string
  /** Đang có phản đối biên bản trả phòng hoặc bảng quyết toán cọc. */
  disputed: boolean
  canDownloadEvidence: boolean
  onShowMoveOut?: () => void
}

/** "Khiếu nại / Tranh chấp": sàn không phân xử; gom phản đối trả phòng và gói bằng chứng. */
export function DisputeCard({
  contractId,
  disputed,
  canDownloadEvidence,
  onShowMoveOut,
}: DisputeCardProps): React.ReactElement {
  return (
    <Card className="gap-3">
      <View className="flex-row items-center gap-2">
        <Ionicons name="scale-outline" size={18} color={themeColors.fg} />
        <Text className="text-base font-bold text-fg">
          Khiếu nại / Tranh chấp
        </Text>
      </View>
      {disputed ? (
        <Pressable
          accessibilityRole="button"
          onPress={onShowMoveOut}
          className="rounded-xl border border-warning p-3"
        >
          <Text className="text-xs text-fg">
            Biên bản trả phòng hoặc bảng quyết toán cọc đang bị phản đối. Xem
            mục trả phòng bên trên.
          </Text>
        </Pressable>
      ) : null}
      <Text className="text-xs leading-5 text-muted">
        Trước khi ký: không đồng ý điều khoản thì hủy hợp đồng. Khi trả phòng:
        phản đối biên bản hoặc bảng quyết toán cọc. Tranh chấp khác: TH-PropTech
        không phân xử, hãy tải gói bằng chứng (hợp đồng đã ký, thanh toán, bàn
        giao, bảo trì, có mã xác thực để đối chiếu) để gửi hòa giải ở cơ sở,
        UBND phường hoặc Tòa án.
      </Text>
      {canDownloadEvidence ? (
        <EvidencePackageButton contractId={contractId} />
      ) : (
        <Text className="text-xs text-muted">
          Gói bằng chứng có sau khi cả hai bên đã ký hợp đồng.
        </Text>
      )}
    </Card>
  )
}
