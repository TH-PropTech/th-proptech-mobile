import { Text, View, FlatList } from 'react-native'

const testimonials = [
  {
    id: '1',
    quote:
      'Tôi rất ấn tượng với tính năng VR 3D. Cấu trúc thực tế giống 100% khi đi xem trực tiếp, tiết kiệm rất nhiều thời gian.',
    author: 'Nguyễn Minh Thảo',
    role: 'Sinh viên Đại học',
    avatar: 'MT',
    stars: 5,
  },
  {
    id: '2',
    quote:
      'Thanh toán đặt cọc và hóa đơn được lưu mã hash trên Blockchain mang lại sự an tâm tuyệt đối. Lịch sử không thể sửa đổi.',
    author: 'Trần Hoàng Long',
    role: 'Kỹ sư phần mềm',
    avatar: 'HL',
    stars: 5,
  },
  {
    id: '3',
    quote:
      'Là chủ căn hộ, TH-PropTech giúp tôi quản lý hợp đồng thuê và lịch xem nhà cực kỳ khoa học.',
    author: 'Phạm Thị Mai',
    role: 'Chủ căn hộ cho thuê',
    avatar: 'PM',
    stars: 5,
  },
]

export function TestimonialsSlider(): React.ReactElement {
  return (
    <View className="gap-4">
      <View className="px-5">
        <Text className="font-mono text-[9px] font-bold uppercase tracking-widest text-primary">
          Ý KIẾN KHÁCH HÀNG
        </Text>
        <Text className="font-display text-base font-bold text-fg mt-1">
          Khách thuê nói gì về chúng tôi?
        </Text>
      </View>

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={testimonials}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 16 }}
        renderItem={({ item }) => (
          <View className="w-72 bg-surface border border-border rounded-2xl p-5 gap-3 shadow-sm">
            <View className="flex-row gap-0.5">
              {[...Array(item.stars)].map((_, i) => (
                <Text key={i} className="text-amber-500 text-xs">
                  ★
                </Text>
              ))}
            </View>
            <Text className="font-body text-xs text-muted leading-5 italic">
              {'"'}
              {item.quote}
              {'"'}
            </Text>
            <View className="flex-row items-center gap-2.5 border-t border-border pt-3 mt-1">
              <View className="h-9 w-9 bg-primary-soft items-center justify-center rounded-full">
                <Text className="font-display font-bold text-[10px] text-primary">
                  {item.avatar}
                </Text>
              </View>
              <View>
                <Text className="font-display font-bold text-xs text-fg">
                  {item.author}
                </Text>
                <Text className="font-body text-[10px] text-muted">
                  {item.role}
                </Text>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  )
}
