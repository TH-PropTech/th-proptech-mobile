import { Text, View, Pressable } from 'react-native'
import Svg, { Line, Circle } from 'react-native-svg'
import type { AnalyticsSectionProps } from './types'

export function BlockchainTrust({
  onExplain,
}: AnalyticsSectionProps): React.ReactElement {
  return (
    <View className="bg-white border border-border rounded-3xl p-5 gap-3">
      <View className="flex-row items-center justify-between w-full">
        <View className="flex-row items-center gap-2">
          <View className="h-2.5 w-2.5 rounded-full bg-success" />
          <Text className="font-display font-extrabold text-base text-fg">
            Xác thực pháp lý Blockchain
          </Text>
        </View>
        <Pressable
          onPress={() =>
            onExplain({
              title: 'Logic tính điểm tín nhiệm (Trust Score)',
              description:
                'Chỉ số tin cậy thể hiện mức độ an toàn pháp lý của căn hộ và độ uy tín của chủ nhà, được tính toán tự động dựa trên hợp đồng thông minh.',
              formula:
                'Score = (Tỷ_lệ_đúng_hạn * 0.5) + (Xác_thực_KYC * 0.3) + (Không_tranh_chấp * 0.2)',
              visualExample:
                'Ví dụ: Căn hộ Vinhomes Central Park này đạt 98 điểm (Mức rất an toàn) nhờ: Sổ hồng đã được mã hóa chuỗi khối (30đ), Danh tính chủ hộ (KYC) trùng khớp 100% với dữ liệu quốc gia (30đ), Lịch sử thanh toán & trả cọc 10 hợp đồng trước đây hoàn toàn đúng hạn (38đ).',
              steps: [
                'Xác thực danh tính chủ hộ (KYC) và kiểm tra tính hợp lệ của Sổ hồng căn hộ.',
                'Đánh giá tỷ lệ thanh toán đúng hạn và lịch sử thực hiện nghĩa vụ qua Smart Contract.',
                'Khấu trừ điểm nếu có tranh chấp hoặc hủy hợp đồng không đúng cam kết.',
              ],
            })
          }
          className="p-1 active:opacity-60"
        >
          <Svg height="20" width="20" viewBox="0 0 24 24">
            <Circle
              cx="12"
              cy="12"
              r="9"
              stroke="#8E7A6E"
              strokeWidth="2"
              fill="none"
            />
            <Circle cx="12" cy="8" r="1.2" fill="#8E7A6E" />
            <Line
              x1="12"
              y1="11.5"
              x2="12"
              y2="16.5"
              stroke="#8E7A6E"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </Svg>
        </Pressable>
      </View>
      <View className="bg-success-soft border border-success/20 rounded-2xl p-4 flex-row items-center justify-between shadow-sm">
        <View className="gap-1">
          <Text className="font-body text-[10px] text-success font-extrabold uppercase tracking-wider">
            Đã xác thực Blockchain
          </Text>
          <Text className="font-display font-black text-xl text-success">
            98% Điểm Tín nhiệm
          </Text>
        </View>
        <View className="bg-white border border-success/30 rounded-xl px-3 py-1.5 shadow-sm">
          <Text className="font-extrabold text-xs text-success">AN TOÀN</Text>
        </View>
      </View>

      <View className="gap-3 mt-1">
        {[
          {
            label:
              'Chủ nhà đã xác minh danh tính khớp với cơ sở dữ liệu quốc gia',
          },
          { label: 'Sổ hồng căn hộ đã được băm Blockchain chống giả mạo' },
          {
            label: 'Hợp đồng được lưu vết chống sửa đổi',
          },
        ].map((item, idx) => (
          <View key={idx} className="flex-row items-start gap-2.5">
            <View className="h-4.5 w-4.5 rounded-full bg-success-soft items-center justify-center mt-0.5 border border-success/10 shadow-sm">
              <View className="h-2 w-2 rounded-full bg-success" />
            </View>
            <Text className="font-body text-xs text-fg/90 font-bold leading-5 flex-1">
              {item.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  )
}
