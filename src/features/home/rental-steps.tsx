import { Text, View } from 'react-native'

const steps = [
  {
    step: '01',
    title: 'Tìm kiếm & Gợi ý AI',
    desc: 'Bộ lọc thông minh theo nhu cầu. Hệ thống AI đề xuất căn hộ phù hợp nhất.',
    icon: 'search' as const,
  },
  {
    step: '02',
    title: 'Tham quan VR Tour 360°',
    desc: 'Trải nghiệm xem phòng từ xa chi tiết với hình ảnh 360° chân thực.',
    icon: 'calendar' as const,
  },
  {
    step: '03',
    title: 'Ký quỹ & Hợp đồng điện tử',
    desc: 'Đặt cọc ký quỹ qua Techcombank và ký số hợp đồng điện tử X.509.',
    icon: 'document-text' as const,
  },
  {
    step: '04',
    title: 'Xác thực Hyperledger Fabric',
    desc: 'Băm mã hóa giao dịch và hợp đồng lên hệ thống Fabric bảo mật, bất biến.',
    icon: 'shield-checkmark' as const,
  },
]

export function RentalSteps(): React.ReactElement {
  return (
    <View className="px-5 gap-4">
      <View>
        <Text className="font-mono text-[9px] font-bold uppercase tracking-widest text-primary">
          CẨM NANG THUÊ CĂN HỘ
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
