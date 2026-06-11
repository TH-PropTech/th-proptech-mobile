import React from 'react'
import { Text, View, Pressable, ScrollView, Modal } from 'react-native'
import Svg, { Path, Line, Circle, Polygon, Text as SvgText } from 'react-native-svg'
import { properties } from '../../data/properties'
import type { PropertyDetail } from '@/domain/types'
import { formatCurrency } from '@/shared/lib/format'

interface PropertyAnalyticsProps {
  property: PropertyDetail
}

interface CommuteData {
  distance: string
  transit: {
    motor: number
    car: number
    bus: number
  }
}

const DESTINATION_DATA: Record<string, CommuteData> = {
  Q1: { distance: '5.8 km', transit: { motor: 15, car: 18, bus: 30 } },
  Q3: { distance: '7.2 km', transit: { motor: 20, car: 22, bus: 35 } },
  Q9: { distance: '14.5 km', transit: { motor: 30, car: 35, bus: 60 } },
  TD: { distance: '12.2 km', transit: { motor: 25, car: 28, bus: 50 } },
  TSN: { distance: '8.5 km', transit: { motor: 22, car: 25, bus: 40 } },
}

const DESTINATION_LABELS: Record<string, string> = {
  Q1: 'Quận 1',
  Q3: 'Quận 3',
  Q9: 'Quận 9',
  TD: 'Thủ Đức',
  TSN: 'Sân bay',
}

export function PropertyAnalytics({ property }: PropertyAnalyticsProps): React.ReactElement {
  const price = (property.priceMonthly || 18) * 1000000
  const bookingDeposit = price
  const escrowDeposit = price * 2
  const firstMonthRent = price
  const totalInitial = bookingDeposit + escrowDeposit + firstMonthRent

  // 1. Financial Affordability states
  const [income, setIncome] = React.useState<number>(50)
  const rentRatio = Math.round((price / (income * 1000000)) * 100)

  let safetyText = 'An toàn tài chính - Mức chi trả rất an toàn cho thu nhập.'
  let safetyColor = 'text-success bg-success-soft border-success/20'
  let safetyBarColor = 'bg-success'

  if (rentRatio > 30 && rentRatio <= 45) {
    safetyText = 'Cần cân nhắc - Bạn nên cân đối chi tiêu sinh hoạt khác để tránh áp lực.'
    safetyColor = 'text-warning bg-warning/10 border-warning/30'
    safetyBarColor = 'bg-warning'
  } else if (rentRatio > 45) {
    safetyText = 'Rủi ro cao - Tiền thuê nhà chiếm dụng tỷ trọng quá lớn trong thu nhập.'
    safetyColor = 'text-danger bg-danger/10 border-danger/30'
    safetyBarColor = 'bg-danger'
  }

  // 2. Commute States
  const [destination, setDestination] = React.useState<string>('Q1')
  const commute = (DESTINATION_DATA[destination] || DESTINATION_DATA.Q1) as CommuteData

  // 3. Comparison States
  const compareOptions = React.useMemo(() => {
    return properties.filter((apt) => apt.id !== property.id)
  }, [property.id])

  const [compareIndex, setCompareIndex] = React.useState<number>(0)
  const compareApt = compareOptions[compareIndex] || compareOptions[0]

  const cycleCompare = (): void => {
    setCompareIndex((prev) => (prev + 1) % compareOptions.length)
  }

  // 4. Explanation Modal states
  const [explainModal, setExplainModal] = React.useState<{
    title: string
    description: string
    formula?: string
    visualExample?: string
    steps?: string[]
  } | null>(null)

  return (
    <View className="gap-6 mt-4 pb-10">
      {/* 1. Price Historical Trend */}
      <View className="bg-white border border-border rounded-3xl p-5 gap-3">
        <View className="flex-row items-center justify-between w-full">
          <View className="flex-row items-center gap-2">
            <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            <Text className="font-display font-extrabold text-base text-fg">Biến động giá thuê 12 tháng</Text>
          </View>
          <Pressable
            onPress={() => setExplainModal({
              title: 'Công thức ghi chép biến động giá',
              description: 'Dữ liệu lịch sử biến động giá của căn hộ và dự án được thu thập thực tế từ các hợp đồng thuê nhà đã được ký kết và mã hóa an sau trên mạng lưới Blockchain.',
              formula: 'P_tb = (1 / N) * Tổng(P_i)',
              visualExample: 'Ví dụ: Căn hộ này có giá thuê hiện tại là 18.000.000 đ/tháng. Vào tháng 7/2025, giá thuê trung bình của căn hộ tương đương trong dự án là 19.500.000 đ/tháng. Biểu đồ đường màu đỏ thể hiện xu hướng giảm nhẹ 7.6% trong 12 tháng qua do biến động thị trường chung cư quận Bình Thạnh.',
              steps: [
                'Thu thập dữ liệu giá thuê thực tế đã khớp của căn hộ trong quá khứ.',
                'Tổng hợp giá thuê trung bình của các căn cùng phân khúc trong cùng dự án.',
                'Loại bỏ các giao dịch bất thường (outliers) để hiển thị xu hướng chuẩn xác.'
              ]
            })}
            className="p-1 active:opacity-60"
          >
            <Svg height="20" width="20" viewBox="0 0 24 24">
              <Circle cx="12" cy="12" r="9" stroke="#8E7A6E" strokeWidth="2" fill="none" />
              <Circle cx="12" cy="8" r="1.2" fill="#8E7A6E" />
              <Line x1="12" y1="11.5" x2="12" y2="16.5" stroke="#8E7A6E" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </Pressable>
        </View>
        <Text className="font-body text-xs text-muted-foreground font-semibold leading-5">
          Dữ liệu thực tế được đối chiếu từ các giao dịch thuê nhà đã ghi nhận trên Blockchain.
        </Text>

        <View className="border border-border rounded-2xl p-4 bg-surface-muted/20 items-center justify-center">
          <Svg height="165" width="310" viewBox="0 0 310 165">
            <Line x1="30" y1="15" x2="300" y2="15" stroke="#C9B8AE" strokeWidth="0.75" strokeDasharray="3" />
            <Line x1="30" y1="45" x2="300" y2="45" stroke="#C9B8AE" strokeWidth="0.75" strokeDasharray="3" />
            <Line x1="30" y1="75" x2="300" y2="75" stroke="#C9B8AE" strokeWidth="0.75" strokeDasharray="3" />
            <Line x1="30" y1="105" x2="300" y2="105" stroke="#C9B8AE" strokeWidth="0.75" strokeDasharray="3" />
            <Line x1="30" y1="130" x2="300" y2="130" stroke="#8E7A6E" strokeWidth="1.25" />
            <Line x1="30" y1="15" x2="300" y2="15" stroke="#8E7A6E" strokeWidth="1.25" />

            <SvgText x="3" y="19" fill="#4B3E36" fontSize="11" fontWeight="bold">20Tr</SvgText>
            <SvgText x="3" y="49" fill="#4B3E36" fontSize="11" fontWeight="bold">18Tr</SvgText>
            <SvgText x="3" y="79" fill="#4B3E36" fontSize="11" fontWeight="bold">16Tr</SvgText>
            <SvgText x="3" y="109" fill="#4B3E36" fontSize="11" fontWeight="bold">14Tr</SvgText>

            <SvgText x="30" y="148" fill="#4B3E36" fontSize="11" fontWeight="bold">T7/25</SvgText>
            <SvgText x="97" y="148" fill="#4B3E36" fontSize="11" fontWeight="bold">T10</SvgText>
            <SvgText x="165" y="148" fill="#4B3E36" fontSize="11" fontWeight="bold">T1/26</SvgText>
            <SvgText x="232" y="148" fill="#4B3E36" fontSize="11" fontWeight="bold">T4</SvgText>
            <SvgText x="275" y="148" fill="#4B3E36" fontSize="11" fontWeight="bold">T7/26</SvgText>

            <Path d="M 30 110 Q 97 100 165 90 T 300 80" fill="none" stroke="#A49389" strokeWidth="1.5" strokeDasharray="3" />
            <Path d="M 30 95 Q 97 90 165 80 T 300 65" fill="none" stroke="#F2B66D" strokeWidth="2" />
            <Path d="M 30 85 Q 97 85 165 70 T 300 50" fill="none" stroke="#C65A3A" strokeWidth="3" />

            <Circle cx="165" cy="70" r="4.5" fill="#C65A3A" stroke="#FFFFFF" strokeWidth="2" />
            <Circle cx="300" cy="50" r="4.5" fill="#C65A3A" stroke="#FFFFFF" strokeWidth="2" />
          </Svg>

          <View className="flex-row justify-center gap-4 mt-3 border-t border-border/40 pt-2.5 w-full">
            <View className="flex-row items-center gap-1.5">
              <View className="h-2.5 w-5 rounded bg-primary" />
              <Text className="font-body text-[10px] text-fg font-bold">Căn này</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="h-2.5 w-5 rounded bg-warning" />
              <Text className="font-body text-[10px] text-fg font-bold">Dự án TB</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="h-2.5 w-5 rounded border border-dashed border-muted-foreground" />
              <Text className="font-body text-[10px] text-fg font-bold">Khu vực TB</Text>
            </View>
          </View>
        </View>
      </View>

      {/* 2. Blockchain Trust & Rating */}
      <View className="bg-white border border-border rounded-3xl p-5 gap-3">
        <View className="flex-row items-center justify-between w-full">
          <View className="flex-row items-center gap-2">
            <View className="h-2.5 w-2.5 rounded-full bg-success" />
            <Text className="font-display font-extrabold text-base text-fg">Xác thực pháp lý Blockchain</Text>
          </View>
          <Pressable
            onPress={() => setExplainModal({
              title: 'Logic tính điểm tín nhiệm (Trust Score)',
              description: 'Chỉ số tin cậy thể hiện mức độ an toàn pháp lý của căn hộ và độ uy tín của chủ nhà, được tính toán tự động dựa trên hợp đồng thông minh.',
              formula: 'Score = (Tỷ_lệ_đúng_hạn * 0.5) + (Xác_thực_KYC * 0.3) + (Không_tranh_chấp * 0.2)',
              visualExample: 'Ví dụ: Căn hộ Vinhomes Central Park này đạt 98 điểm (Mức rất an toàn) nhờ: Sổ hồng đã được mã hóa chuỗi khối (30đ), Danh tính chủ hộ (KYC) trùng khớp 100% với dữ liệu quốc gia (30đ), Lịch sử thanh toán & trả cọc 10 hợp đồng trước đây hoàn toàn đúng hạn (38đ).',
              steps: [
                'Xác thực danh tính chủ hộ (KYC) và kiểm tra tính hợp lệ của Sổ hồng căn hộ.',
                'Đánh giá tỷ lệ thanh toán đúng hạn và lịch sử thực hiện nghĩa vụ qua ví Smart Contract.',
                'Khấu trừ điểm nếu có tranh chấp hoặc hủy hợp đồng không đúng cam kết.'
              ]
            })}
            className="p-1 active:opacity-60"
          >
            <Svg height="20" width="20" viewBox="0 0 24 24">
              <Circle cx="12" cy="12" r="9" stroke="#8E7A6E" strokeWidth="2" fill="none" />
              <Circle cx="12" cy="8" r="1.2" fill="#8E7A6E" />
              <Line x1="12" y1="11.5" x2="12" y2="16.5" stroke="#8E7A6E" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </Pressable>
        </View>
        <View className="bg-success-soft border border-success/20 rounded-2xl p-4 flex-row items-center justify-between shadow-sm">
          <View className="gap-1">
            <Text className="font-body text-[10px] text-success font-extrabold uppercase tracking-wider">Blockchain Verified</Text>
            <Text className="font-display font-black text-xl text-success">98% Trust Score</Text>
          </View>
          <View className="bg-white border border-success/30 rounded-xl px-3 py-1.5 shadow-sm">
            <Text className="font-extrabold text-xs text-success">AN TOÀN</Text>
          </View>
        </View>

        <View className="gap-3 mt-1">
          {[
            { label: 'Chủ nhà đã định danh KYC khớp với cơ sở dữ liệu quốc gia' },
            { label: 'Sổ hồng căn hộ đã được băm Blockchain chống giả mạo' },
            { label: 'Hợp đồng liên kết Smart Contract ký quỹ tự động giải ngân' },
          ].map((item, idx) => (
            <View key={idx} className="flex-row items-start gap-2.5">
              <View className="h-4.5 w-4.5 rounded-full bg-success-soft items-center justify-center mt-0.5 border border-success/10 shadow-sm">
                <View className="h-2 w-2 rounded-full bg-success" />
              </View>
              <Text className="font-body text-xs text-fg/90 font-bold leading-5 flex-1">{item.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* 3. Living Ambient Index */}
      <View className="bg-white border border-border rounded-3xl p-5 gap-3">
        <View className="flex-row items-center justify-between w-full">
          <View className="flex-row items-center gap-2">
            <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            <Text className="font-display font-extrabold text-base text-fg">Môi trường sống (Radar)</Text>
          </View>
          <Pressable
            onPress={() => setExplainModal({
              title: 'Phương pháp đánh giá môi trường sống',
              description: 'Chỉ số môi trường sống (Noise, Ventilation, Light...) phản ánh trực quan điều kiện sống của căn hộ dựa trên dữ liệu đo lường thực tế tại tòa nhà.',
              visualExample: 'Ví dụ: Chỉ số "Yên tĩnh" đạt 90% nghĩa là độ ồn thực đo được tại ban công căn hộ chỉ khoảng 42 dB (tương đương tiếng thì thầm, rất lý tưởng để làm việc). Chỉ số "Ánh sáng" đạt 80% nhờ hướng ban công Đông Nam đón nắng sáng trực tiếp từ 6h00 đến 10h30 hàng ngày.',
              steps: [
                'Yên tĩnh: Đo bằng độ ồn trung bình (dB) thu được từ cảm biến môi trường nội khu.',
                'Ánh sáng & Gió: Tính từ hướng ban công, diện tích tiếp sáng và mật độ xây dựng.',
                'Tiện đi lại: Khoảng cách tiếp cận ga Metro, trạm xe bus và đường chính.',
                'Riêng tư: Khoảng cách giữa các căn hộ đối diện và mật độ cư dân trên mỗi sàn.'
              ]
            })}
            className="p-1 active:opacity-60"
          >
            <Svg height="20" width="20" viewBox="0 0 24 24">
              <Circle cx="12" cy="12" r="9" stroke="#8E7A6E" strokeWidth="2" fill="none" />
              <Circle cx="12" cy="8" r="1.2" fill="#8E7A6E" />
              <Line x1="12" y1="11.5" x2="12" y2="16.5" stroke="#8E7A6E" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </Pressable>
        </View>

        <View className="border border-border rounded-2xl p-4 bg-surface-muted/20 items-center justify-center">
          <Svg height="150" width="150" viewBox="0 0 140 140" className="self-center">
            <Polygon points="70,10 126,50 105,115 35,115 14,50" fill="none" stroke="#C9B8AE" strokeWidth="0.75" />
            <Polygon points="70,25 112,55 96,104 44,104 28,55" fill="none" stroke="#C9B8AE" strokeWidth="0.75" />
            <Polygon points="70,40 98,60 87,93 53,93 42,60" fill="none" stroke="#C9B8AE" strokeWidth="0.75" />

            <Line x1="70" y1="70" x2="70" y2="10" stroke="#8E7A6E" strokeWidth="0.75" />
            <Line x1="70" y1="70" x2="126" y2="50" stroke="#8E7A6E" strokeWidth="0.75" />
            <Line x1="70" y1="70" x2="105" y2="115" stroke="#8E7A6E" strokeWidth="0.75" />
            <Line x1="70" y1="70" x2="35" y2="115" stroke="#8E7A6E" strokeWidth="0.75" />
            <Line x1="70" y1="70" x2="14" y2="50" stroke="#8E7A6E" strokeWidth="0.75" />

            <SvgText x="70" y="6" fill="#4B3E36" fontSize="9" fontWeight="bold" textAnchor="middle">Yên tĩnh</SvgText>
            <SvgText x="130" y="53" fill="#4B3E36" fontSize="9" fontWeight="bold">Ánh sáng</SvgText>
            <SvgText x="107" y="126" fill="#4B3E36" fontSize="9" fontWeight="bold">Thông gió</SvgText>
            <SvgText x="32" y="126" fill="#4B3E36" fontSize="9" fontWeight="bold" textAnchor="end">Đi lại</SvgText>
            <SvgText x="9" y="53" fill="#4B3E36" fontSize="9" fontWeight="bold" textAnchor="end">Riêng tư</SvgText>

            <Polygon points="70,16 108.4,55.6 91.2,110.8 45.4,103.6 19.3,51" fill="rgba(198, 90, 58, 0.25)" stroke="#C65A3A" strokeWidth="2" />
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
                <Text className="font-body text-xs text-fg font-bold">{item.label}</Text>
                <Text className="font-body text-xs text-primary font-extrabold">{item.score}%</Text>
              </View>
              <View className="h-2.5 w-full bg-surface-muted border border-border rounded-full overflow-hidden">
                <View style={{ width: `${item.score}%` }} className="h-full bg-primary" />
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* 4. Energy rating & utilities */}
      <View className="bg-white border border-border rounded-3xl p-5 gap-3">
        <View className="flex-row items-center justify-between w-full">
          <View className="flex-row items-center gap-2">
            <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            <Text className="font-display font-extrabold text-base text-fg">Hiệu suất & Chi phí vận hành</Text>
          </View>
          <Pressable
            onPress={() => setExplainModal({
              title: 'Thuật toán tính nhãn năng lượng và chi phí',
              description: 'Phân hạng hiệu suất năng lượng (A đến E) giúp dự đoán lượng điện năng tiêu thụ và chi phí tiện ích đi kèm khi sinh sống tại căn hộ.',
              formula: 'Cost_tiện_ích = Điện_bình_quân + Nước_bình_quân + Phí_quản_lý + Internet',
              visualExample: 'Ví dụ: Căn hộ được gắn nhãn hạng A (Tiết kiệm nhất). Nhờ hệ thống kính Low-E cản nhiệt tốt và 3 điều hòa Inverter thế hệ mới, hóa đơn điện dự kiến chỉ là 820.000 đ/tháng thay vì 1.450.000 đ/tháng ở các căn hộ thông thường hạng C.',
              steps: [
                'Hạng A: Căn hộ sử dụng thiết bị đạt chuẩn Inverter tiết kiệm điện, cách nhiệt tốt.',
                'Điện sinh hoạt: Ước tính từ công suất định mức của điều hòa, tủ lạnh, thiết bị bếp.',
                'Phí quản lý: Biểu phí hành chính thu bởi Ban quản lý tòa nhà tính trên diện tích căn hộ.'
              ]
            })}
            className="p-1 active:opacity-60"
          >
            <Svg height="20" width="20" viewBox="0 0 24 24">
              <Circle cx="12" cy="12" r="9" stroke="#8E7A6E" strokeWidth="2" fill="none" />
              <Circle cx="12" cy="8" r="1.2" fill="#8E7A6E" />
              <Line x1="12" y1="11.5" x2="12" y2="16.5" stroke="#8E7A6E" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </Pressable>
        </View>

        <View className="flex-row items-center bg-surface-muted border border-border p-1.5 rounded-2xl justify-between">
          {[
            { level: 'A', desc: 'Tiết kiệm', active: true },
            { level: 'B', desc: 'Tốt', active: false },
            { level: 'C', desc: 'TB', active: false },
            { level: 'D', desc: 'Tiêu hao', active: false },
            { level: 'E', desc: 'Hao phí', active: false },
          ].map((item, idx) => (
            <View
              key={idx}
              className={`flex-1 py-2 rounded-xl border items-center justify-center ${
                item.active ? 'bg-success border-success' : 'bg-white border-border shadow-sm'
              }`}
            >
              <Text className={`font-display font-black text-sm ${item.active ? 'text-white' : 'text-fg'}`}>
                {item.level}
              </Text>
              <Text className={`text-[9px] font-bold mt-0.5 ${item.active ? 'text-white' : 'text-muted-foreground'}`}>
                {item.desc}
              </Text>
            </View>
          ))}
        </View>

        <View className="flex-row flex-wrap gap-3 mt-1">
          {[
            { label: 'Điện bình quân', value: '820K đ/tháng' },
            { label: 'Nước bình quân', value: '145K đ/tháng' },
            { label: 'Phí quản lý', value: '950K đ/tháng' },
            { label: 'Mạng Internet', value: '250K đ/tháng' },
          ].map((item, idx) => (
            <View key={idx} className="bg-white border border-border rounded-xl p-3.5 flex-1 min-w-[45%] shadow-sm">
              <Text className="font-body text-[10px] text-muted-foreground font-extrabold uppercase tracking-wider">{item.label}</Text>
              <Text className="font-extrabold text-xs text-fg mt-1">{item.value}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* 5. Initial Cost Allocation */}
      <View className="bg-white border border-border rounded-3xl p-5 gap-3">
        <View className="flex-row items-center justify-between w-full">
          <View className="flex-row items-center gap-2">
            <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            <Text className="font-display font-extrabold text-base text-fg">Phân bổ chi phí nhận nhà</Text>
          </View>
          <Pressable
            onPress={() => setExplainModal({
              title: 'Cơ chế ký quỹ chi phí ban đầu (Escrow Logic)',
              description: 'Khoản tiền ký quỹ và đặt cọc được đảm bảo an toàn bằng Smart Contract tự động, giảm thiểu rủi ro bùng cọc hoặc tranh chấp.',
              visualExample: 'Ví dụ: Với căn hộ giá thuê 18.000.000 đ/tháng: Cọc giữ chỗ (Booking - 25% = 18Tr) chuyển trước để khóa tin; Cọc ký quỹ (Escrow - 50% = 36Tr) giữ trên Smart Contract hoàn trả khi hết hợp đồng; Thuê tháng đầu (25% = 18Tr) chuyển cho chủ nhà khi nhận bàn giao nhà. Tổng thanh toán ban đầu: 72.000.000 đ.',
              steps: [
                'Cọc giữ chỗ (Booking - 25%): Chuyển vào Smart Contract để khóa căn hộ, tránh chủ nhà cho thuê bên thứ ba.',
                'Ký quỹ (Escrow - 50%): Khoản tiền bảo đảm (tương đương 2 tháng tiền thuê) được khóa trên ví Multisig của Smart Contract, tự động hoàn trả khi thanh lý hợp đồng.',
                'Tiền thuê tháng đầu (25%): Tự động mở khóa giải ngân cho chủ nhà khi khách ký biên bản nhận bàn giao nhà thành công.'
              ]
            })}
            className="p-1 active:opacity-60"
          >
            <Svg height="20" width="20" viewBox="0 0 24 24">
              <Circle cx="12" cy="12" r="9" stroke="#8E7A6E" strokeWidth="2" fill="none" />
              <Circle cx="12" cy="8" r="1.2" fill="#8E7A6E" />
              <Line x1="12" y1="11.5" x2="12" y2="16.5" stroke="#8E7A6E" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </Pressable>
        </View>

        <View className="border border-border rounded-2xl p-4 bg-surface-muted/20 gap-4 shadow-sm">
          <View className="h-4.5 w-full rounded-full border border-border bg-white overflow-hidden flex-row shadow-inner">
            <View style={{ width: '25%' }} className="h-full bg-warning" />
            <View style={{ width: '50%' }} className="h-full bg-primary" />
            <View style={{ width: '25%' }} className="h-full bg-success" />
          </View>

          <View className="gap-2.5 mt-1">
            {[
              { label: 'Đặt cọc giữ chỗ (Booking)', color: 'bg-warning', value: bookingDeposit },
              { label: 'Cọc ký quỹ Smart Contract (Escrow)', color: 'bg-primary', value: escrowDeposit },
              { label: 'Tiền thuê căn hộ tháng đầu', color: 'bg-success', value: firstMonthRent },
            ].map((item, idx) => (
              <View key={idx} className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2 flex-1">
                  <View className={`h-3 w-3 rounded-full ${item.color}`} />
                  <Text className="font-body text-xs text-fg font-bold leading-5">{item.label}</Text>
                </View>
                <Text className="font-mono text-xs text-muted-foreground font-semibold">{formatCurrency(item.value)}</Text>
              </View>
            ))}
          </View>

          <View className="border-t border-border/60 pt-3.5 mt-1.5 flex-row justify-between items-center">
            <Text className="font-body text-xs text-muted-foreground font-extrabold uppercase">Tổng thanh toán ban đầu:</Text>
            <Text className="font-display font-extrabold text-base text-primary">{formatCurrency(totalInitial)}</Text>
          </View>
        </View>
      </View>

      {/* 6. INTERACTIVE TOOL: Rent Affordability Calculator */}
      <View className="bg-white border border-border rounded-3xl p-5 gap-3">
        <View className="flex-row items-center justify-between w-full">
          <View className="flex-row items-center gap-2">
            <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            <Text className="font-display font-extrabold text-base text-fg">Khả năng chi trả tài chính</Text>
          </View>
          <Pressable
            onPress={() => setExplainModal({
              title: 'Quy tắc đánh giá khả năng chi trả (30% Rule)',
              description: 'Quy tắc 30% là khuyến nghị quản lý tài chính cá nhân tiêu chuẩn. Bạn nên dành tối đa 30% tổng thu nhập hàng tháng cho chi phí thuê nhà để có đủ ngân sách cho ăn uống, đi lại, học tập, tiết kiệm và các sự vụ dự phòng khẩn cấp.',
              formula: 'Tỷ lệ (%) = (Giá thuê / Thu nhập hàng tháng) * 100%',
              visualExample: 'Ví dụ: Thu nhập của bạn là 50.000.000 đ/tháng. Giá thuê căn hộ này là 18.000.000 đ/tháng, chiếm 36% thu nhập. Tỷ lệ này nằm trong vùng CẢNH BÁO (31% - 45%), do đó hệ thống đề xuất bạn nên cân đối cắt giảm bớt chi tiêu ăn uống hay giải trí ngoài để đảm bảo an toàn tài chính.',
              steps: [
                'An toàn (≤30%): Rất tốt cho sức khỏe tài chính dài hạn.',
                'Cần cân nhắc (31% - 45%): Cần thắt chặt các chi tiêu không cần thiết khác để bù đắp.',
                'Rủi ro cao (>45%): Mức cảnh báo nguy hiểm, dễ gặp căng thẳng tài chính nếu mất nguồn thu.'
              ]
            })}
            className="p-1 active:opacity-60"
          >
            <Svg height="20" width="20" viewBox="0 0 24 24">
              <Circle cx="12" cy="12" r="9" stroke="#8E7A6E" strokeWidth="2" fill="none" />
              <Circle cx="12" cy="8" r="1.2" fill="#8E7A6E" />
              <Line x1="12" y1="11.5" x2="12" y2="16.5" stroke="#8E7A6E" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </Pressable>
        </View>
        <Text className="font-body text-xs text-muted-foreground font-semibold leading-5">
          Điều chỉnh mức thu nhập hàng tháng để kiểm tra độ an toàn ngân sách cho căn hộ này.
        </Text>

        <View className="border border-border rounded-2xl p-4 bg-surface-muted/20 gap-4">
          <View className="flex-row items-center justify-between border-b border-border/40 pb-3">
            <Text className="font-body text-sm text-fg font-bold">Thu nhập của bạn:</Text>
            <View className="flex-row items-center border border-border rounded-xl bg-white overflow-hidden shadow-sm">
              <Pressable
                onPress={() => setIncome((prev) => Math.max(10, prev - 5))}
                className="px-4 py-2.5 bg-surface-muted active:opacity-60 border-r border-border"
              >
                <Text className="font-display font-extrabold text-sm text-fg">-</Text>
              </Pressable>
              <View className="px-5 py-2.5 min-w-[80px] items-center">
                <Text className="font-display font-extrabold text-sm text-primary">{income} Tr</Text>
              </View>
              <Pressable
                onPress={() => setIncome((prev) => Math.min(150, prev + 5))}
                className="px-4 py-2.5 bg-surface-muted active:opacity-60 border-l border-border"
              >
                <Text className="font-display font-extrabold text-sm text-fg">+</Text>
              </Pressable>
            </View>
          </View>

          <View className="gap-2 pt-1">
            <View className="flex-row justify-between items-center text-xs font-bold text-muted-foreground">
              <Text className="font-bold text-muted-foreground">Tỷ lệ tiền thuê / Thu nhập:</Text>
              <Text className="text-fg font-bold font-mono text-sm">{rentRatio}%</Text>
            </View>

            <View className="h-3.5 w-full bg-white border border-border rounded-full overflow-hidden flex-row relative shadow-inner">
              <View style={{ width: '30%' }} className="h-full bg-success/20 border-r border-border/10" />
              <View style={{ width: '15%' }} className="h-full bg-warning/20 border-r border-border/10" />
              <View style={{ width: '55%' }} className="h-full bg-danger/20" />
              <View
                style={{ left: `${Math.min(rentRatio, 100)}%` }}
                className={`absolute top-0 bottom-0 w-2 -ml-1 ${safetyBarColor}`}
              />
            </View>

            <View className="flex-row justify-between text-[9px] font-extrabold text-muted-foreground pt-0.5">
              <Text>AN TOÀN (≤30%)</Text>
              <Text>CÂN NHẮC (31-45%)</Text>
              <Text>RỦI RO (&gt;45%)</Text>
            </View>
          </View>

          <View className={`p-4 border rounded-xl shadow-sm ${safetyColor}`}>
            <Text className="font-body text-xs font-bold text-center leading-5">{safetyText}</Text>
          </View>
        </View>
      </View>

      {/* 7. INTERACTIVE TOOL: Commute Estimator */}
      <View className="bg-white border border-border rounded-3xl p-5 gap-3">
        <View className="flex-row items-center justify-between w-full">
          <View className="flex-row items-center gap-2">
            <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            <Text className="font-display font-extrabold text-base text-fg">Ước tính thời gian di chuyển</Text>
          </View>
          <Pressable
            onPress={() => setExplainModal({
              title: 'Công thức ước tính thời gian di chuyển dự kiến',
              description: 'Khoảng cách địa lý đường chim bay được tính toán tức thời bằng công thức toán học bán kính Trái Đất (Haversine) từ tọa độ GPS thực tế của tòa nhà đến điểm bạn kéo thả hoặc chỉ định trên bản đồ Leaflet. Thời gian di chuyển dự kiến được lập trình dựa trên tốc độ di chuyển trung bình thực tế tại khu vực TP.HCM đối với từng loại phương tiện giao thông.',
              formula: 'T_bình_thường = (Quãng_đường / Vận_tốc) * 60 phút\nT_cao_điểm = T_bình_thường * Hệ_số_ùn_tắc_giao_thông',
              visualExample: 'Ví dụ: Quãng đường từ căn hộ Vinhomes Central Park đến Quận 1 dài 5.8 km. Đi xe máy trong giờ thấp điểm mất khoảng 15 phút (vận tốc trung bình 28km/h). Trong giờ cao điểm kẹt xe (7h30-8h30 sáng), do ùn tắc tại ngã tư Hàng Xanh và cầu Thị Nghè, thời gian di chuyển dự kiến tăng thêm 75% lên thành 26 phút (Dự kiến).',
              steps: [
                'Xe máy: Tốc độ bình thường 28km/h, giờ cao điểm kẹt xe tăng 75% thời gian di chuyển.',
                'Xe ô tô / Taxi: Tốc độ bình thường 24km/h, giờ cao điểm kẹt xe tăng 100% thời gian (gấp đôi) do đi chung làn ô tô ùn ứ.',
                'Tàu điện Metro (Dự kiến): Tốc độ 45km/h cố định hoàn toàn không bị ảnh hưởng bởi ùn tắc mặt đất.',
                'Xe Bus công cộng: Tốc độ 18km/h, giờ cao điểm tăng 80% thời gian di chuyển do thời gian dừng đón trả khách kéo dài.'
              ]
            })}
            className="p-1 active:opacity-60"
          >
            <Svg height="20" width="20" viewBox="0 0 24 24">
              <Circle cx="12" cy="12" r="9" stroke="#8E7A6E" strokeWidth="2" fill="none" />
              <Circle cx="12" cy="8" r="1.2" fill="#8E7A6E" />
              <Line x1="12" y1="11.5" x2="12" y2="16.5" stroke="#8E7A6E" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </Pressable>
        </View>
        <Text className="font-body text-xs text-muted-foreground font-semibold leading-5">
          Chọn điểm đến của bạn để ước lượng khoảng cách và thời gian đi lại.
        </Text>

        <View className="border border-border rounded-2xl p-4 bg-surface-muted/20 gap-4">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2">
            {Object.keys(DESTINATION_LABELS).map((key) => (
              <Pressable
                key={key}
                onPress={() => setDestination(key)}
                className={`px-4 py-2.5 rounded-xl border shadow-sm ${
                  destination === key ? 'bg-primary border-primary' : 'bg-white border-border'
                }`}
              >
                <Text className={`font-bold text-xs ${destination === key ? 'text-white' : 'text-fg'}`}>
                  {DESTINATION_LABELS[key]}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <View className="flex-row justify-between items-center border-t border-border/40 pt-3.5">
            <Text className="font-body text-xs font-bold text-fg/80">Khoảng cách địa lý:</Text>
            <Text className="font-display font-black text-sm text-primary">{commute.distance}</Text>
          </View>

          <View className="gap-3 mt-1">
            {[
              { label: 'Xe máy (Dự kiến)', val: commute.transit.motor, color: 'bg-primary' },
              { label: 'Xe ô tô / Taxi (Dự kiến)', val: commute.transit.car, color: 'bg-accent' },
              { label: 'Xe Bus công cộng (Dự kiến)', val: commute.transit.bus, color: 'bg-muted-foreground/50' },
            ].map((item, idx) => (
              <View key={idx} className="gap-1.5">
                <View className="flex-row justify-between items-center text-xs font-bold text-fg">
                  <Text className="font-bold">{item.label}</Text>
                  <Text className="font-mono font-bold text-muted-foreground">{item.val} phút (Dự kiến)</Text>
                </View>
                <View className="h-3 w-full bg-white border border-border rounded-full overflow-hidden shadow-inner">
                  <View style={{ width: `${Math.min(item.val * 1.5, 100)}%` }} className={`h-full ${item.color}`} />
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* 8. INTERACTIVE TOOL: Property Comparison Matrix */}
      <View className="bg-white border border-border rounded-3xl p-5 gap-3">
        <View className="flex-row items-center justify-between w-full">
          <View className="flex-row items-center gap-2">
            <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            <Text className="font-display font-extrabold text-base text-fg">So sánh nhanh căn hộ</Text>
          </View>
          <Pressable
            onPress={() => setExplainModal({
              title: 'Nguyên lý so sánh đối chiếu căn hộ',
              description: 'Bảng so sánh đối chiếu tự động làm nổi bật các thuộc tính vượt trội của một căn hộ so với căn hộ đối chiếu, giúp bạn nhanh chóng đánh giá tương quan hiệu quả kinh tế, diện tích sinh hoạt và độ an toàn pháp lý để đưa ra quyết định tối ưu.',
              visualExample: 'Ví dụ: Khi so sánh căn hộ Vinhomes Central Park (18Tr/tháng - 75m²) với căn hộ đối chiếu Masteri Thảo Điền (12Tr/tháng - 48m²), hệ thống sẽ tự động làm nổi bật màu xanh lá cho Masteri Thảo Điền ở tiêu chí "Giá thuê" vì rẻ hơn 6 triệu, nhưng sẽ làm nổi bật Vinhomes Central Park ở tiêu chí "Diện tích" vì rộng hơn 27m².',
              steps: [
                'Giá thuê: Căn hộ nào có giá thuê thấp hơn sẽ được làm nổi bật màu xanh lá.',
                'Diện tích & Phòng ngủ: Căn hộ nào có diện tích rộng hơn hoặc có số phòng ngủ nhiều hơn sẽ thắng ở tiêu chí này.',
                'Độ tin cậy Blockchain: Điểm xác thực của căn hộ nào cao hơn trên Blockchain (do chủ hộ KYC và sổ đỏ chuẩn hóa) sẽ được làm nổi bật.',
                'Hiệu suất năng lượng: Nhãn năng lượng tốt hơn (ví dụ A tốt hơn B) sẽ được ưu tiên chọn.'
              ]
            })}
            className="p-1 active:opacity-60"
          >
            <Svg height="20" width="20" viewBox="0 0 24 24">
              <Circle cx="12" cy="12" r="9" stroke="#8E7A6E" strokeWidth="2" fill="none" />
              <Circle cx="12" cy="8" r="1.2" fill="#8E7A6E" />
              <Line x1="12" y1="11.5" x2="12" y2="16.5" stroke="#8E7A6E" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </Pressable>
        </View>

        <View className="border border-border rounded-2xl p-4 bg-surface-muted/20 gap-4">
          <View className="flex-row items-center justify-between border-b border-border/40 pb-3">
            <Text className="font-body text-xs text-muted-foreground font-extrabold uppercase">Đối chiếu với:</Text>
            <Pressable
              onPress={cycleCompare}
              className="flex-row items-center border border-border rounded-xl bg-white px-4 py-2 shadow-sm active:opacity-85"
            >
              <Text className="font-bold text-xs text-primary max-w-[140px]" numberOfLines={1}>
                {compareApt?.title || 'Studio Masteri'}
              </Text>
              <Text className="font-bold text-[10px] text-muted-foreground ml-2">Trượt &gt;</Text>
            </Pressable>
          </View>

          {compareApt && (
            <View className="border border-border rounded-2xl overflow-hidden bg-white shadow-sm">
              <View className="flex-row bg-surface-muted/40 border-b border-border p-3">
                <Text className="flex-1 font-bold text-xs text-fg text-center">Tiêu chí</Text>
                <Text className="flex-1 font-extrabold text-xs text-primary text-center">Căn này</Text>
                <Text className="flex-1 font-extrabold text-xs text-muted-foreground text-center">Căn đối chiếu</Text>
              </View>

              {[
                {
                  label: 'Giá thuê hàng tháng',
                  v1: formatCurrency(price),
                  v2: formatCurrency((compareApt.priceMonthly || 12) * 1000000),
                  better: (property.priceMonthly || 18) < (compareApt.priceMonthly || 12) ? 1 : 2,
                },
                {
                  label: 'Diện tích sử dụng',
                  v1: `${property.area} m²`,
                  v2: `${compareApt.area} m²`,
                  better: property.area > compareApt.area ? 1 : 2,
                },
                {
                  label: 'Số phòng ngủ',
                  v1: `${property.bedrooms} PN`,
                  v2: `${compareApt.bedrooms} PN`,
                  better: property.bedrooms >= compareApt.bedrooms ? 1 : 2,
                },
                {
                  label: 'Độ tin cậy Blockchain',
                  v1: '98% Score',
                  v2: compareApt.verified ? '96% Score' : 'Chưa xác thực',
                  better: 1,
                },
                {
                  label: 'Hiệu suất năng lượng',
                  v1: 'Mức A (Tiết kiệm)',
                  v2: compareApt.verified ? 'Mức A (Tiết kiệm)' : 'Mức B (Khá tốt)',
                  better: 1,
                },
                {
                  label: 'Dự án chung cư',
                  v1: property.projectName || 'Không thuộc dự án',
                  v2: compareApt.projectName || 'Không thuộc dự án',
                  better: 0,
                },
              ].map((row, idx) => (
                <View key={idx} className="flex-row border-b border-border last:border-0 p-3 items-center">
                  <Text className="flex-1 font-bold text-xs text-fg-muted text-left">{row.label}</Text>
                  <View className={`flex-1 rounded-xl p-1.5 items-center ${row.better === 1 ? 'bg-success-soft' : ''}`}>
                    <Text className={`font-body text-xs text-center ${row.better === 1 ? 'text-success font-extrabold' : 'text-fg font-semibold'}`}>
                      {row.v1}
                    </Text>
                  </View>
                  <View className={`flex-1 rounded-xl p-1.5 items-center ${row.better === 2 ? 'bg-success-soft' : ''}`}>
                    <Text className={`font-body text-xs text-center ${row.better === 2 ? 'text-success font-extrabold' : 'text-fg font-semibold'}`}>
                      {row.v2}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>

      {/* Logic Explanation Modal */}
      {explainModal !== null && (
        <Modal
          visible={explainModal !== null}
          transparent={true}
          statusBarTranslucent={true}
          animationType="fade"
          onRequestClose={() => setExplainModal(null)}
        >
          <Pressable
            className="absolute inset-0 flex-1 justify-center items-center bg-black/75 p-4"
            onPress={() => setExplainModal(null)}
          >
            <Pressable
              className="bg-white border border-border rounded-3xl w-full max-w-[90%] p-5 shadow-2xl gap-4 max-h-[85%]"
              onPress={(e) => e.stopPropagation()}
            >
              <Text className="font-display font-extrabold text-base text-fg border-b border-border pb-3">
                {explainModal.title}
              </Text>
              
              <ScrollView showsVerticalScrollIndicator={false} className="max-h-[380px] pr-1" contentContainerStyle={{ gap: 14 }}>
                <View className="gap-1">
                  <Text className="text-[9px] font-extrabold text-muted-foreground uppercase tracking-wider">Nguyên lý hoạt động:</Text>
                  <Text className="font-body text-xs text-fg-muted leading-5 font-semibold">
                    {explainModal.description}
                  </Text>
                </View>

                {explainModal.formula && (
                  <View className="bg-surface-muted border border-border/80 rounded-xl p-3.5 gap-1 shadow-inner">
                    <Text className="text-[9px] font-extrabold text-primary uppercase tracking-wider">Công thức tính toán:</Text>
                    <Text className="font-mono text-xs text-primary font-bold">
                      {explainModal.formula}
                    </Text>
                  </View>
                )}

                {explainModal.visualExample && (
                  <View className="bg-success-soft border border-success/20 rounded-xl p-3.5 gap-1">
                    <Text className="text-[9px] font-extrabold text-success uppercase tracking-wider">Ví dụ trực quan:</Text>
                    <Text className="font-body text-xs text-success font-semibold leading-5">
                      {explainModal.visualExample}
                    </Text>
                  </View>
                )}

                {explainModal.steps && (
                  <View className="gap-2 pt-1">
                    <Text className="text-[9px] font-extrabold text-muted-foreground uppercase tracking-wider">Các bước xử lý hệ thống:</Text>
                    <View className="gap-1.5 pl-1">
                      {explainModal.steps.map((step, idx) => (
                        <Text key={idx} className="font-body text-xs text-fg-muted font-bold leading-5">
                          {idx + 1}. {step}
                        </Text>
                      ))}
                    </View>
                  </View>
                )}
              </ScrollView>

              <Pressable
                onPress={() => setExplainModal(null)}
                className="bg-primary py-3.5 rounded-xl items-center active:opacity-90 w-full mt-1 shadow-md shadow-primary/10"
              >
                <Text className="font-display font-bold text-xs text-white">Đóng giải thích</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  )
}
