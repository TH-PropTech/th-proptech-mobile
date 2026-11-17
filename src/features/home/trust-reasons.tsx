import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

const reasons = [
  {
    title: 'Tiết kiệm thời gian',
    desc: 'VR 360°, lọc thông minh, đặt lịch tự động.',
    icon: 'time' as const,
  },
  {
    title: 'Không lo giả mạo',
    desc: 'Ảnh thực tế, diện tích chính xác, giá gốc.',
    icon: 'shield-checkmark' as const,
  },
  {
    title: 'Hợp đồng minh bạch',
    desc: 'Ký điện tử, lưu trên Blockchain.',
    icon: 'document-text' as const,
  },
  {
    title: 'Miễn phí giao dịch',
    desc: 'Trong thời gian triển khai chương trình quảng bá.',
    icon: 'wallet' as const,
  },
  {
    title: 'AI gợi ý thông minh',
    desc: 'Đề xuất căn hộ phù hợp, giải thích rõ ràng.',
    icon: 'sparkles' as const,
  },
  {
    title: 'Hỗ trợ tận tâm',
    desc: 'Tư vấn nhanh, đồng hành suốt hành trình.',
    icon: 'people' as const,
  },
]

export function TrustReasons(): React.ReactElement {
  return (
    <View className="px-5 gap-4">
      <View>
        <Text className="font-mono text-[9px] font-bold uppercase tracking-widest text-primary">
          TẠI SAO CHỌN CHÚNG TÔI
        </Text>
        <Text className="font-display text-base font-bold text-fg mt-1">
          Lý do hàng nghìn người tin dùng
        </Text>
      </View>

      <View className="flex-row flex-wrap justify-between gap-y-3">
        {reasons.map(item => (
          <View
            key={item.title}
            className="w-[48%] bg-surface border border-border rounded-2xl p-4 items-center gap-2.5 shadow-sm"
          >
            <View className="h-11 w-11 bg-primary-soft items-center justify-center rounded-xl">
              <Ionicons name={item.icon} size={22} color="#C65A3A" />
            </View>
            <Text className="font-display font-bold text-xs text-fg text-center">
              {item.title}
            </Text>
            <Text className="font-body text-[10px] text-muted text-center leading-4">
              {item.desc}
            </Text>
          </View>
        ))}
      </View>
    </View>
  )
}
