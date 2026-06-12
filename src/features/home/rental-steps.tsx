import { Text, View } from 'react-native'

const steps = [
  {
    step: '01',
    title: 'Tìm kiếm & Lọc căn hộ',
    desc: 'Bộ lọc thông minh theo khu vực, giá, diện tích. AI gợi ý căn hộ phù hợp nhất.',
    icon: 'search' as const,
  },
  {
    step: '02',
    title: 'Đặt lịch xem thực tế',
    desc: 'Chọn ngày giờ thuận tiện. Xem trước không gian qua VR Tour 360°.',
    icon: 'calendar' as const,
  },
  {
    step: '03',
    title: 'Đặt cọc & Tạo hợp đồng',
    desc: 'Thanh toán đặt cọc an toàn. Hợp đồng tự động với điều khoản rõ ràng.',
    icon: 'document-text' as const,
  },
  {
    step: '04',
    title: 'Thanh toán & Blockchain',
    desc: 'Giao dịch được ghi nhận hash lên Blockchain. Minh bạch, chống sửa đổi.',
    icon: 'shield-checkmark' as const,
  },
]

export function RentalSteps(): React.ReactElement {
  return (
    <View className="px-5 gap-4">
      <View>
        <Text className="font-mono text-[9px] font-bold uppercase tracking-widest text-primary">
          QUY TRÌNH THUÊ CĂN HỘ
        </Text>
        <Text className="font-display text-base font-bold text-fg mt-1">
          Minh bạch từng bước
        </Text>
      </View>

      <View className="gap-3">
        {steps.map((item, idx) => (
          <View
            key={item.step}
            className="bg-surface border border-border rounded-2xl p-4 flex-row gap-3.5 items-start shadow-sm"
          >
            <View className="h-10 w-10 bg-primary-soft items-center justify-center rounded-xl border border-primary/10">
              <Text className="font-display font-bold text-xs text-primary">
                {item.step}
              </Text>
            </View>
            <View className="flex-1 gap-1">
              <Text className="font-display font-bold text-sm text-fg">
                {item.title}
              </Text>
              <Text className="font-body text-xs text-muted leading-5">
                {item.desc}
              </Text>
            </View>
            {idx < steps.length - 1 && (
              <View className="absolute -bottom-3 left-9 h-3 w-px bg-border" />
            )}
          </View>
        ))}
      </View>
    </View>
  )
}
