import { Text, View, Pressable } from 'react-native'
import Svg, { Path, Line, Circle, Text as SvgText } from 'react-native-svg'
import type { AnalyticsSectionProps } from './types'

export function PriceTrendChart({
  onExplain,
}: AnalyticsSectionProps): React.ReactElement {
  return (
    <View className="bg-white border border-border rounded-3xl p-5 gap-3">
      <View className="flex-row items-center justify-between w-full">
        <View className="flex-row items-center gap-2">
          <View className="h-2.5 w-2.5 rounded-full bg-primary" />
          <Text className="font-display font-extrabold text-base text-fg">
            Biến động giá thuê 12 tháng
          </Text>
        </View>
        <Pressable
          onPress={() =>
            onExplain({
              title: 'Công thức ghi chép biến động giá',
              description:
                'Dữ liệu lịch sử biến động giá của căn hộ và dự án được thu thập thực tế từ các hợp đồng thuê nhà đã được ký kết và mã hóa an sau trên mạng lưới Blockchain.',
              formula: 'P_tb = (1 / N) * Tổng(P_i)',
              visualExample:
                'Ví dụ: Căn hộ này có giá thuê hiện tại là 18.000.000 đ/tháng. Vào tháng 7/2025, giá thuê trung bình của căn hộ tương đương trong dự án là 19.500.000 đ/tháng. Biểu đồ đường màu đỏ thể hiện xu hướng giảm nhẹ 7.6% trong 12 tháng qua do biến động thị trường chung cư quận Bình Thạnh.',
              steps: [
                'Thu thập dữ liệu giá thuê thực tế đã khớp của căn hộ trong quá khứ.',
                'Tổng hợp giá thuê trung bình của các căn cùng phân khúc trong cùng dự án.',
                'Loại bỏ các giao dịch bất thường (outliers) để hiển thị xu hướng chuẩn xác.',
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
      <Text className="font-body text-xs text-muted-foreground font-semibold leading-5">
        Dữ liệu thực tế được đối chiếu từ các giao dịch thuê nhà đã ghi nhận
        trên Blockchain.
      </Text>

      <View className="border border-border rounded-2xl p-4 bg-surface-muted/20 items-center justify-center">
        <Svg height="165" width="310" viewBox="0 0 310 165">
          <Line
            x1="30"
            y1="15"
            x2="300"
            y2="15"
            stroke="#C9B8AE"
            strokeWidth="0.75"
            strokeDasharray="3"
          />
          <Line
            x1="30"
            y1="45"
            x2="300"
            y2="45"
            stroke="#C9B8AE"
            strokeWidth="0.75"
            strokeDasharray="3"
          />
          <Line
            x1="30"
            y1="75"
            x2="300"
            y2="75"
            stroke="#C9B8AE"
            strokeWidth="0.75"
            strokeDasharray="3"
          />
          <Line
            x1="30"
            y1="105"
            x2="300"
            y2="105"
            stroke="#C9B8AE"
            strokeWidth="0.75"
            strokeDasharray="3"
          />
          <Line
            x1="30"
            y1="130"
            x2="300"
            y2="130"
            stroke="#8E7A6E"
            strokeWidth="1.25"
          />
          <Line
            x1="30"
            y1="15"
            x2="300"
            y2="15"
            stroke="#8E7A6E"
            strokeWidth="1.25"
          />

          <SvgText x="3" y="19" fill="#4B3E36" fontSize="11" fontWeight="bold">
            20Tr
          </SvgText>
          <SvgText x="3" y="49" fill="#4B3E36" fontSize="11" fontWeight="bold">
            18Tr
          </SvgText>
          <SvgText x="3" y="79" fill="#4B3E36" fontSize="11" fontWeight="bold">
            16Tr
          </SvgText>
          <SvgText x="3" y="109" fill="#4B3E36" fontSize="11" fontWeight="bold">
            14Tr
          </SvgText>

          <SvgText
            x="30"
            y="148"
            fill="#4B3E36"
            fontSize="11"
            fontWeight="bold"
          >
            T7/25
          </SvgText>
          <SvgText
            x="97"
            y="148"
            fill="#4B3E36"
            fontSize="11"
            fontWeight="bold"
          >
            T10
          </SvgText>
          <SvgText
            x="165"
            y="148"
            fill="#4B3E36"
            fontSize="11"
            fontWeight="bold"
          >
            T1/26
          </SvgText>
          <SvgText
            x="232"
            y="148"
            fill="#4B3E36"
            fontSize="11"
            fontWeight="bold"
          >
            T4
          </SvgText>
          <SvgText
            x="275"
            y="148"
            fill="#4B3E36"
            fontSize="11"
            fontWeight="bold"
          >
            T7/26
          </SvgText>

          <Path
            d="M 30 110 Q 97 100 165 90 T 300 80"
            fill="none"
            stroke="#A49389"
            strokeWidth="1.5"
            strokeDasharray="3"
          />
          <Path
            d="M 30 95 Q 97 90 165 80 T 300 65"
            fill="none"
            stroke="#F2B66D"
            strokeWidth="2"
          />
          <Path
            d="M 30 85 Q 97 85 165 70 T 300 50"
            fill="none"
            stroke="#C65A3A"
            strokeWidth="3"
          />

          <Circle
            cx="165"
            cy="70"
            r="4.5"
            fill="#C65A3A"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <Circle
            cx="300"
            cy="50"
            r="4.5"
            fill="#C65A3A"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
        </Svg>

        <View className="flex-row justify-center gap-4 mt-3 border-t border-border/40 pt-2.5 w-full">
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-5 rounded bg-primary" />
            <Text className="font-body text-[10px] text-fg font-bold">
              Căn này
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-5 rounded bg-warning" />
            <Text className="font-body text-[10px] text-fg font-bold">
              Dự án TB
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-5 rounded border border-dashed border-muted-foreground" />
            <Text className="font-body text-[10px] text-fg font-bold">
              Khu vực TB
            </Text>
          </View>
        </View>
      </View>
    </View>
  )
}
