import { Text, View } from 'react-native'

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('vi-VN')

/** Ai mở tranh chấp, lúc nào, lý do gì; hiện cho cả hai bên. */
export function DisputeNotice({
  dispute,
}: {
  dispute: { by: string; note: string; at: string } | null | undefined
}): React.ReactElement | null {
  if (!dispute) return null
  return (
    <View className="gap-1 rounded-xl border border-danger p-3">
      <Text className="text-xs font-bold text-danger">
        Tranh chấp do {dispute.by === 'landlord' ? 'chủ nhà' : 'khách thuê'} mở
        ngày {formatDate(dispute.at)}
      </Text>
      <Text className="text-xs text-fg">Lý do: {dispute.note}</Text>
      <Text className="text-xs text-muted">
        Nền tảng chỉ lưu chứng cứ, không phân xử. Hai bên tự thỏa thuận hoặc nhờ
        cơ quan có thẩm quyền.
      </Text>
    </View>
  )
}
