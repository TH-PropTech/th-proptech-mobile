import { Text, View, Pressable } from 'react-native'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

const features = [
  {
    icon: 'search' as const,
    title: 'Tìm kiếm & Lọc thông minh',
    desc: 'Lọc nhanh căn hộ theo khu vực, mức giá, diện tích. Hình ảnh thực tế, cập nhật thời gian thực.',
    route: '/(tabs)/explore',
  },
  {
    icon: 'cube' as const,
    title: 'VR Tour 360° trực quan',
    desc: 'Tham quan phòng từ xa qua công nghệ 360° VR. Xem chi tiết cấu trúc phòng trước khi đi thực tế.',
    route: '/(tabs)/explore',
  },
  {
    icon: 'shield-checkmark' as const,
    title: 'Blockchain bảo mật giao dịch',
    desc: 'Bảo mật hợp đồng và đặt cọc bằng Blockchain. Ghi nhận vĩnh viễn hóa đơn chống sửa đổi.',
    route: '/(tabs)/journey',
  },
  {
    icon: 'chatbubbles' as const,
    title: 'Tư vấn trực tiếp 24/7',
    desc: 'Đội ngũ tư vấn chuyên nghiệp đồng hành cùng bạn suốt hành trình thuê nhà.',
    route: '/(tabs)/assistant',
  },
]

export function PlatformFeatures(): React.ReactElement {
  return (
    <View className="px-5 gap-4">
      <View>
        <Text className="font-mono text-[9px] font-bold uppercase tracking-widest text-primary">
          HỆ SINH THÁI TH-PROPTECH
        </Text>
        <Text className="font-display text-base font-bold text-fg mt-1">
          Nền tảng thuê nhà thế hệ mới
        </Text>
      </View>

      <View className="gap-3">
        {features.map(item => (
          <Pressable
            key={item.title}
            onPress={() => router.push(item.route as Href)}
            className="bg-surface border border-border rounded-2xl p-4 flex-row gap-3.5 items-start active:bg-surface-muted shadow-sm"
          >
            <View className="h-10 w-10 bg-primary-soft items-center justify-center rounded-xl mt-0.5">
              <Ionicons name={item.icon} size={20} color="#C65A3A" />
            </View>
            <View className="flex-1 gap-1">
              <Text className="font-display font-bold text-sm text-fg">
                {item.title}
              </Text>
              <Text className="font-body text-xs text-muted leading-5">
                {item.desc}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={16}
              color="#A49389"
              style={{ marginTop: 4 }}
            />
          </Pressable>
        ))}
      </View>
    </View>
  )
}
