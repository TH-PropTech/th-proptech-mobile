import React from 'react'
import { Alert, Pressable, Text, View } from 'react-native'
import Svg, {
  Rect,
  Circle,
  Line,
  Text as SvgText,
  Path,
} from 'react-native-svg'
import { Badge } from '@/shared/ui/badge'
import { RentalBill } from './types'
import { LandlordEscrow } from './landlord-escrow'
import { LandlordProfit } from './landlord-profit'
import { DEMO_MODE_LABEL } from '@/shared/ui/demo-mode-label'

export interface TabBillsProps {
  role: 'tenant' | 'landlord'
  bills: RentalBill[]
  firstMonthPaid: boolean
}

export function TabBills({
  role,
  bills,
  firstMonthPaid,
}: TabBillsProps): React.ReactElement {
  const handlePdfExport = (): void => {
    Alert.alert('Tải xuống', 'Đã tải thành công file hóa đơn PDF tháng này.')
  }

  return (
    <View className="gap-4">
      {/* Financial analysis SVG Chart */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-3">
        <Text className="self-start rounded-full bg-warning-soft px-2 py-1 text-[10px] font-bold text-warning">
          {DEMO_MODE_LABEL}
        </Text>
        <View className="flex-row justify-between items-center">
          <View className="flex-1 pr-2">
            <Text className="font-display font-bold text-xs text-fg">
              {role === 'tenant'
                ? 'Phân bổ chi phí hàng tháng'
                : 'Báo cáo doanh thu ròng'}
            </Text>
            <Text className="text-[9px] text-muted mt-0.5">
              Đơn vị: Việt Nam Đồng (VND)
            </Text>
          </View>
          <Pressable
            onPress={handlePdfExport}
            className="bg-surface border border-border rounded-xl px-2.5 py-1.5 active:bg-surface-muted"
          >
            <Text className="font-bold text-[9px] text-fg">Xuất PDF</Text>
          </Pressable>
        </View>

        {/* SVG Visual Rendering */}
        <View className="h-44 bg-surface-muted/30 border border-border/40 rounded-xl items-center justify-center p-2">
          {role === 'tenant' ? (
            /* Bar Chart */
            <Svg width="280" height="150" viewBox="0 0 280 150">
              <Line
                x1="30"
                y1="10"
                x2="30"
                y2="120"
                stroke="#E3D8D0"
                strokeWidth="1"
              />
              <Line
                x1="30"
                y1="120"
                x2="270"
                y2="120"
                stroke="#E3D8D0"
                strokeWidth="1"
              />

              <Line
                x1="30"
                y1="40"
                x2="270"
                y2="40"
                stroke="#E3D8D0"
                strokeWidth="1"
                strokeDasharray="3"
              />
              <Line
                x1="30"
                y1="80"
                x2="270"
                y2="80"
                stroke="#E3D8D0"
                strokeWidth="1"
                strokeDasharray="3"
              />

              {/* Y Label */}
              <SvgText
                x="25"
                y="43"
                textAnchor="end"
                fill="#A49389"
                fontSize="8"
                fontWeight="bold"
              >
                18M
              </SvgText>
              <SvgText
                x="25"
                y="83"
                textAnchor="end"
                fill="#A49389"
                fontSize="8"
                fontWeight="bold"
              >
                5M
              </SvgText>
              <SvgText
                x="25"
                y="123"
                textAnchor="end"
                fill="#A49389"
                fontSize="8"
                fontWeight="bold"
              >
                0
              </SvgText>

              {/* Bar 1 - Rent (18M) */}
              <Rect
                x="50"
                y="40"
                width="25"
                height="80"
                rx="3"
                fill="#C65A3A"
              />
              <SvgText
                x="62.5"
                y="32"
                textAnchor="middle"
                fill="#C65A3A"
                fontSize="8"
                fontWeight="bold"
              >
                18M
              </SvgText>
              <SvgText
                x="62.5"
                y="132"
                textAnchor="middle"
                fill="#2B211E"
                fontSize="8"
              >
                Thuê
              </SvgText>

              {/* Bar 2 - Elec (850k) */}
              <Rect
                x="105"
                y="110"
                width="25"
                height="10"
                rx="3"
                fill="#F2B66D"
              />
              <SvgText
                x="117.5"
                y="102"
                textAnchor="middle"
                fill="#7A6A61"
                fontSize="8"
                fontWeight="bold"
              >
                850k
              </SvgText>
              <SvgText
                x="117.5"
                y="132"
                textAnchor="middle"
                fill="#2B211E"
                fontSize="8"
              >
                Điện
              </SvgText>

              {/* Bar 3 - Water (250k) */}
              <Rect
                x="160"
                y="116"
                width="25"
                height="4"
                rx="2"
                fill="#6B8E4E"
              />
              <SvgText
                x="172.5"
                y="108"
                textAnchor="middle"
                fill="#7A6A61"
                fontSize="8"
                fontWeight="bold"
              >
                250k
              </SvgText>
              <SvgText
                x="172.5"
                y="132"
                textAnchor="middle"
                fill="#2B211E"
                fontSize="8"
              >
                Nước
              </SvgText>

              {/* Bar 4 - Service (450k) */}
              <Rect
                x="215"
                y="114"
                width="25"
                height="6"
                rx="2"
                fill="#A49389"
              />
              <SvgText
                x="227.5"
                y="106"
                textAnchor="middle"
                fill="#7A6A61"
                fontSize="8"
                fontWeight="bold"
              >
                450k
              </SvgText>
              <SvgText
                x="227.5"
                y="132"
                textAnchor="middle"
                fill="#2B211E"
                fontSize="8"
              >
                QLý
              </SvgText>
            </Svg>
          ) : (
            /* Line Chart */
            <Svg width="280" height="150" viewBox="0 0 280 150">
              <Line
                x1="35"
                y1="10"
                x2="35"
                y2="120"
                stroke="#E3D8D0"
                strokeWidth="1"
              />
              <Line
                x1="35"
                y1="120"
                x2="270"
                y2="120"
                stroke="#E3D8D0"
                strokeWidth="1"
              />

              <Line
                x1="35"
                y1="35"
                x2="270"
                y2="35"
                stroke="#E3D8D0"
                strokeWidth="1"
                strokeDasharray="3"
              />
              <Line
                x1="35"
                y1="75"
                x2="270"
                y2="75"
                stroke="#E3D8D0"
                strokeWidth="1"
                strokeDasharray="3"
              />

              {/* Y Label */}
              <SvgText
                x="30"
                y="38"
                textAnchor="end"
                fill="#A49389"
                fontSize="8"
                fontWeight="bold"
              >
                20M
              </SvgText>
              <SvgText
                x="30"
                y="78"
                textAnchor="end"
                fill="#A49389"
                fontSize="8"
                fontWeight="bold"
              >
                10M
              </SvgText>
              <SvgText
                x="30"
                y="123"
                textAnchor="end"
                fill="#A49389"
                fontSize="8"
                fontWeight="bold"
              >
                0
              </SvgText>

              {/* Area Under Line */}
              <Path
                d="M 50 120 L 50 40 L 90 40 L 130 42 L 170 40 L 210 40 L 250 50 L 250 120 Z"
                fill="rgba(198, 90, 58, 0.08)"
              />
              <Path
                d="M 50 40 L 90 40 L 130 42 L 170 40 L 210 40 L 250 50"
                fill="none"
                stroke="#C65A3A"
                strokeWidth="2"
              />

              <Circle cx="50" cy="40" r="3" fill="#C65A3A" />
              <Circle cx="90" cy="40" r="3" fill="#C65A3A" />
              <Circle cx="130" cy="42" r="3" fill="#C65A3A" />
              <Circle cx="170" cy="40" r="3" fill="#C65A3A" />
              <Circle cx="210" cy="40" r="3" fill="#C65A3A" />
              <Circle cx="250" cy="50" r="3" fill="#C65A3A" />

              {/* Month Label */}
              <SvgText
                x="50"
                y="132"
                textAnchor="middle"
                fill="#2B211E"
                fontSize="8"
              >
                Th1
              </SvgText>
              <SvgText
                x="90"
                y="132"
                textAnchor="middle"
                fill="#2B211E"
                fontSize="8"
              >
                Th2
              </SvgText>
              <SvgText
                x="130"
                y="132"
                textAnchor="middle"
                fill="#2B211E"
                fontSize="8"
              >
                Th3
              </SvgText>
              <SvgText
                x="170"
                y="132"
                textAnchor="middle"
                fill="#2B211E"
                fontSize="8"
              >
                Th4
              </SvgText>
              <SvgText
                x="210"
                y="132"
                textAnchor="middle"
                fill="#2B211E"
                fontSize="8"
              >
                Th5
              </SvgText>
              <SvgText
                x="250"
                y="132"
                textAnchor="middle"
                fill="#2B211E"
                fontSize="8"
              >
                Th6
              </SvgText>
            </Svg>
          )}
        </View>
      </View>

      {/* Transactions List */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-3">
        <View>
          <Text className="font-display font-bold text-xs text-fg">
            {role === 'tenant'
              ? 'Hóa đơn cần thanh toán'
              : 'Khoản ký quỹ & dòng tiền'}
          </Text>
          <Text className="text-[9px] text-muted mt-0.5">
            Thanh toán được xử lý tự động qua ngân hàng liên kết Techcombank
          </Text>
        </View>

        <View className="gap-2.5">
          {role === 'tenant' ? (
            bills.map(b => (
              <View
                key={b.id}
                className="border border-border/60 rounded-xl p-3 flex-row justify-between items-center bg-surface/50"
              >
                <View className="flex-1 pr-2">
                  <Text className="font-semibold text-xs text-fg">
                    {b.title}
                  </Text>
                  <Text className="text-[10px] text-muted mt-0.5">
                    Hạn: {b.dueDate}
                  </Text>
                </View>
                <View className="items-end gap-1.5">
                  <Text className="font-bold text-xs text-fg">
                    {b.amount.toLocaleString()} VND
                  </Text>
                  <Badge variant={b.status === 'paid' ? 'success' : 'warning'}>
                    {b.status === 'paid' ? 'Đã đóng' : 'Chờ thanh toán'}
                  </Badge>
                </View>
              </View>
            ))
          ) : (
            <>
              {/* Landlord Income list */}
              <View className="border border-border/60 rounded-xl p-3 flex-row justify-between items-center bg-surface/50">
                <View className="flex-1">
                  <Text className="font-semibold text-xs text-fg">
                    Tiền cọc bảo chứng (Ký quỹ Techcombank)
                  </Text>
                  <Text className="text-[10px] text-muted mt-0.5">
                    Ghi nhận bất biến trên sổ sách của hệ thống Fabric
                  </Text>
                </View>
                <View className="items-end gap-1">
                  <Text className="font-bold text-xs text-fg">
                    18.000.000 VND
                  </Text>
                  <Badge variant="success">Khóa ký quỹ</Badge>
                </View>
              </View>

              <View className="border border-border/60 rounded-xl p-3 flex-row justify-between items-center bg-surface/50">
                <View className="flex-1">
                  <Text className="font-semibold text-xs text-fg">
                    Tiền nhà tháng đầu (Nhận qua ngân hàng)
                  </Text>
                  <Text className="text-[10px] text-muted mt-0.5">
                    {firstMonthPaid ? 'Giao dịch hoàn tất' : 'Đang chờ đóng'}
                  </Text>
                </View>
                <View className="items-end gap-1">
                  <Text className="font-bold text-xs text-fg">
                    18.000.000 VND
                  </Text>
                  <Badge variant={firstMonthPaid ? 'success' : 'warning'}>
                    {firstMonthPaid ? 'Đã nhận' : 'Chờ đóng'}
                  </Badge>
                </View>
              </View>
            </>
          )}
        </View>
      </View>

      {role === 'landlord' && (
        <>
          <LandlordEscrow />
          <LandlordProfit />
        </>
      )}
    </View>
  )
}
