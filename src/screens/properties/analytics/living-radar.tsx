import { Text, View, Pressable } from 'react-native'
import Svg, { Polygon, Line, Circle, Text as SvgText } from 'react-native-svg'
import type { AnalyticsSectionProps } from './types'

export function LivingRadar({
  onExplain,
}: AnalyticsSectionProps): React.ReactElement {
  return (
    <View className="bg-white border border-border rounded-3xl p-5 gap-3">
      <View className="flex-row items-center justify-between w-full">
        <View className="flex-row items-center gap-2">
          <View className="h-2.5 w-2.5 rounded-full bg-primary" />
          <Text className="font-display font-extrabold text-base text-fg">
            Môi trường sống
          </Text>
        </View>
        <Pressable
          onPress={() =>
            onExplain({
              title: 'Phương pháp đánh giá môi trường sống',
              description:
                'Chỉ số môi trường sống (Noise, Ventilation, Light...) phản ánh trực quan điều kiện sống của căn hộ dựa trên dữ liệu đo lường thực tế tại tòa nhà.',
              visualExample:
                'Ví dụ: Chỉ số "Yên tĩnh" đạt 90% nghĩa là độ ồn thực đo được tại ban công căn hộ chỉ khoảng 42 dB (tương đương tiếng thì thầm, rất lý tưởng để làm việc). Chỉ số "Ánh sáng" đạt 80% nhờ hướng ban công Đông Nam đón nắng sáng trực tiếp từ 6h00 đến 10h30 hàng ngày.',
              steps: [
                'Yên tĩnh: Đo bằng độ ồn trung bình (dB) thu được từ cảm biến môi trường nội khu.',
                'Ánh sáng & Gió: Tính từ hướng ban công, diện tích tiếp sáng và mật độ xây dựng.',
                'Tiện đi lại: Khoảng cách tiếp cận ga Metro, trạm xe bus và đường chính.',
                'Riêng tư: Khoảng cách giữa các căn hộ đối diện và mật độ cư dân trên mỗi sàn.',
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

      <View className="border border-border rounded-2xl p-4 bg-surface-muted/20 items-center justify-center">
        <Svg
          height="176"
          width="260"
          viewBox="-48 -14 236 160"
          className="self-center"
        >
          <Polygon
            points="70,10 126,50 105,115 35,115 14,50"
            fill="none"
            stroke="#C9B8AE"
            strokeWidth="0.75"
          />
          <Polygon
            points="70,25 112,55 96,104 44,104 28,55"
            fill="none"
            stroke="#C9B8AE"
            strokeWidth="0.75"
          />
          <Polygon
            points="70,40 98,60 87,93 53,93 42,60"
            fill="none"
            stroke="#C9B8AE"
            strokeWidth="0.75"
          />

          <Line
            x1="70"
            y1="70"
            x2="70"
            y2="10"
            stroke="#8E7A6E"
            strokeWidth="0.75"
          />
          <Line
            x1="70"
            y1="70"
            x2="126"
            y2="50"
            stroke="#8E7A6E"
            strokeWidth="0.75"
          />
          <Line
            x1="70"
            y1="70"
            x2="105"
            y2="115"
            stroke="#8E7A6E"
            strokeWidth="0.75"
          />
          <Line
            x1="70"
            y1="70"
            x2="35"
            y2="115"
            stroke="#8E7A6E"
            strokeWidth="0.75"
          />
          <Line
            x1="70"
            y1="70"
            x2="14"
            y2="50"
            stroke="#8E7A6E"
            strokeWidth="0.75"
          />

          <SvgText
            x="70"
            y="6"
            fill="#4B3E36"
            fontSize="9"
            fontWeight="bold"
            textAnchor="middle"
          >
            Yên tĩnh
          </SvgText>
          <SvgText
            x="130"
            y="53"
            fill="#4B3E36"
            fontSize="9"
            fontWeight="bold"
            textAnchor="start"
          >
            Ánh sáng
          </SvgText>
          <SvgText
            x="107"
            y="126"
            fill="#4B3E36"
            fontSize="9"
            fontWeight="bold"
            textAnchor="start"
          >
            Thông gió
          </SvgText>
          <SvgText
            x="32"
            y="126"
            fill="#4B3E36"
            fontSize="9"
            fontWeight="bold"
            textAnchor="end"
          >
            Đi lại
          </SvgText>
          <SvgText
            x="9"
            y="53"
            fill="#4B3E36"
            fontSize="9"
            fontWeight="bold"
            textAnchor="end"
          >
            Riêng tư
          </SvgText>

          <Polygon
            points="70,16 108.4,55.6 91.2,110.8 45.4,103.6 19.3,51"
            fill="rgba(198, 90, 58, 0.25)"
            stroke="#C65A3A"
            strokeWidth="2"
          />
        </Svg>
      </View>

      <View className="gap-3 mt-2">
        {[
          { label: 'Sự yên tĩnh', score: 90 },
          { label: 'Ánh sáng tự nhiên', score: 80 },
          { label: 'Độ thông gió đối lưu', score: 85 },
          { label: 'Thuận tiện đi lại', score: 70 },
          { label: 'Sự riêng tư căn hộ', score: 92 },
        ].map((item, idx) => (
          <View key={idx} className="gap-1.5">
            <View className="flex-row justify-between items-center">
              <Text className="font-body text-xs text-fg font-bold">
                {item.label}
              </Text>
              <Text className="font-body text-xs text-primary font-extrabold">
                {item.score}%
              </Text>
            </View>
            <View className="h-2.5 w-full bg-surface-muted border border-border rounded-full overflow-hidden">
              <View
                style={{ width: `${item.score}%` }}
                className="h-full bg-primary"
              />
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}
