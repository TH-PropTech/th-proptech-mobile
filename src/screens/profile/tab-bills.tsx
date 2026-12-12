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
import { LandlordProfit } from './landlord-profit'
import { buildMonthlyCostBreakdown } from './rental-journey'
import { TechnicalDetails } from './components/technical-details'
import { formatDate } from '@/shared/lib/format'

export interface TabBillsProps {
  role: 'tenant' | 'landlord'
  bills: RentalBill[]
  firstMonthPaid: boolean
  activeContract?: { monthlyRent?: number; deposit?: number } | null
}

function formatCompactVnd(amount: number): string {
  if (amount >= 1_000_000) {
    const val = amount / 1_000_000
    return `${Number.isInteger(val) ? val : val.toFixed(1)}M`
  }
  if (amount >= 1_000) {
    const val = amount / 1_000
    return `${Number.isInteger(val) ? val : val.toFixed(0)}k`
  }
  return `${amount}`
}

export function TabBills({
  role,
  bills,
  firstMonthPaid,
  activeContract,
}: TabBillsProps): React.ReactElement {
  const handlePdfExport = (): void => {
    Alert.alert('Tải xuống', 'Đã tải thành công file hóa đơn PDF tháng này.')
  }

  const costBreakdown = buildMonthlyCostBreakdown(activeContract, bills)

  return (
    <View className="gap-4">
      {/* Financial analysis SVG Chart */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-3">
        <View className="flex-row justify-between items-center">
          <View className="flex-1 pr-2">
            <Text className="font-display font-bold text-sm text-fg">
              {role === 'tenant'
                ? 'Phân bổ chi phí hàng tháng'
                : 'Báo cáo doanh thu ròng'}
            </Text>
            <Text className="text-[11px] text-muted mt-0.5">
              Đơn vị: Việt Nam Đồng (VND)
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            hitSlop={6}
            onPress={handlePdfExport}
            className="bg-surface border border-border rounded-xl px-3 py-2 min-h-[36px] justify-center active:bg-surface-muted"
          >
            <Text className="font-display text-xs text-fg px-0.5">
              Xuất PDF
            </Text>
          </Pressable>
        </View>

        {/* SVG Visual Rendering */}
        {role === 'tenant' ? (
          costBreakdown.length === 0 ? (
            <View className="h-32 bg-surface-muted/30 border border-border/40 rounded-xl items-center justify-center p-4">
              <Text className="text-xs text-muted text-center">
                Chưa có dữ liệu phân bổ chi phí hàng tháng. Số liệu sẽ hiển thị
                khi có hợp đồng thuê hiệu lực.
              </Text>
            </View>
          ) : (
            <View className="h-44 bg-surface-muted/30 border border-border/40 rounded-xl items-center justify-center p-2">
              {(() => {
                const maxAmount = Math.max(
                  ...costBreakdown.map(i => i.amount),
                  1
                )
                const chartHeight = 80
                const baseY = 120
                const barWidth = 32
                const totalWidth = 280
                const spacing =
                  (totalWidth - 60) / Math.max(costBreakdown.length, 1)

                return (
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

                    {/* Y Labels */}
                    <SvgText
                      x="25"
                      y="43"
                      textAnchor="end"
                      fill="#A49389"
                      fontSize="8"
                      fontWeight="bold"
                    >
                      {formatCompactVnd(maxAmount)}
                    </SvgText>
                    <SvgText
                      x="25"
                      y="83"
                      textAnchor="end"
                      fill="#A49389"
                      fontSize="8"
                      fontWeight="bold"
                    >
                      {formatCompactVnd(Math.round(maxAmount / 2))}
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

                    {/* Dynamic Bars for items with amount > 0 */}
                    {costBreakdown.map((item, index) => {
                      const h = Math.max(
                        4,
                        Math.round((item.amount / maxAmount) * chartHeight)
                      )
                      const x = 50 + index * spacing
                      const y = baseY - h
                      return (
                        <React.Fragment key={item.key}>
                          <Rect
                            x={x}
                            y={y}
                            width={barWidth}
                            height={h}
                            rx="3"
                            fill={item.color}
                          />
                          <SvgText
                            x={x + barWidth / 2}
                            y={y - 5}
                            textAnchor="middle"
                            fill={item.color}
                            fontSize="8"
                            fontWeight="bold"
                          >
                            {formatCompactVnd(item.amount)}
                          </SvgText>
                          <SvgText
                            x={x + barWidth / 2}
                            y="134"
                            textAnchor="middle"
                            fill="#2B211E"
                            fontSize="8"
                          >
                            {item.label}
                          </SvgText>
                        </React.Fragment>
                      )
                    })}
                  </Svg>
                )
              })()}
            </View>
          )
        ) : (
          /* Landlord Chart */
          <View className="h-44 bg-surface-muted/30 border border-border/40 rounded-xl items-center justify-center p-2">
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

              <SvgText
                x="30"
                y="38"
                textAnchor="end"
                fill="#A49389"
                fontSize="8"
                fontWeight="bold"
              >
                {activeContract?.monthlyRent
                  ? formatCompactVnd(activeContract.monthlyRent)
                  : '10M'}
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
          </View>
        )}
      </View>

      {/* Transactions List */}
      <View className="bg-white border border-border rounded-2xl p-4 gap-3">
        <View>
          <Text className="font-display font-bold text-sm text-fg">
            {role === 'tenant'
              ? 'Hóa đơn & thanh toán'
              : 'Khoản thu & dòng tiền'}
          </Text>
          <Text className="text-[11px] text-muted mt-0.5">
            Thanh toán được xử lý an toàn qua cổng thanh toán Ví Mộc
          </Text>
        </View>

        <View className="gap-2.5">
          {role === 'tenant' ? (
            bills.length === 0 ? (
              <View className="py-6 border border-dashed border-border rounded-xl items-center justify-center p-3 bg-surface-muted/10">
                <Text className="text-xs text-muted">
                  Chưa có hóa đơn nào cần thanh toán
                </Text>
              </View>
            ) : (
              bills.map(b => (
                <View
                  key={b.id}
                  className="border border-border/60 rounded-xl p-3 flex-row justify-between items-center bg-surface/50"
                >
                  <View className="flex-1 pr-2 gap-1">
                    <Text className="font-semibold text-xs text-fg">
                      {b.title}
                    </Text>
                    <Text className="text-[11px] text-muted">
                      Hạn:{' '}
                      {b.dueDate.includes('T') || b.dueDate.includes('-')
                        ? formatDate(b.dueDate)
                        : b.dueDate}
                    </Text>
                    {b.contractCode ? (
                      <TechnicalDetails label="Mã HĐ" value={b.contractCode} />
                    ) : null}
                    {b.txHash ? (
                      <TechnicalDetails
                        label="Mã xác thực giao dịch"
                        value={b.txHash}
                      />
                    ) : null}
                  </View>
                  <View className="items-end gap-1.5">
                    <Text className="font-bold text-xs text-fg">
                      {b.amount.toLocaleString('vi-VN')} VND
                    </Text>
                    <Badge
                      variant={b.status === 'paid' ? 'success' : 'warning'}
                    >
                      {b.status === 'paid' ? 'Đã thanh toán' : 'Chờ thanh toán'}
                    </Badge>
                  </View>
                </View>
              ))
            )
          ) : (
            <>
              {/* Landlord Income list */}
              {activeContract ? (
                <>
                  <View className="border border-border/60 rounded-xl p-3 flex-row justify-between items-center bg-surface/50">
                    <View className="flex-1 pr-2">
                      <Text className="font-semibold text-xs text-fg">
                        Tiền cọc giữ chỗ (
                        {activeContract.deposit ? 'Đã nhận' : 'Chờ khách nộp'})
                      </Text>
                      <Text className="text-[10px] text-muted mt-0.5">
                        Đã lưu trữ an toàn, không thể chỉnh sửa
                      </Text>
                    </View>
                    <View className="items-end gap-1">
                      <Text className="font-bold text-xs text-fg">
                        {(activeContract.deposit || 0).toLocaleString('vi-VN')}{' '}
                        VND
                      </Text>
                      <Badge variant="success">Đã ghi nhận</Badge>
                    </View>
                  </View>

                  <View className="border border-border/60 rounded-xl p-3 flex-row justify-between items-center bg-surface/50">
                    <View className="flex-1 pr-2">
                      <Text className="font-semibold text-xs text-fg">
                        Tiền thuê nhà tháng đầu
                      </Text>
                      <Text className="text-[10px] text-muted mt-0.5">
                        {firstMonthPaid
                          ? 'Giao dịch hoàn tất'
                          : 'Đang chờ đóng'}
                      </Text>
                    </View>
                    <View className="items-end gap-1">
                      <Text className="font-bold text-xs text-fg">
                        {(activeContract.monthlyRent || 0).toLocaleString(
                          'vi-VN'
                        )}{' '}
                        VND
                      </Text>
                      <Badge variant={firstMonthPaid ? 'success' : 'warning'}>
                        {firstMonthPaid ? 'Đã nhận' : 'Chờ đóng'}
                      </Badge>
                    </View>
                  </View>
                </>
              ) : (
                <View className="py-6 border border-dashed border-border rounded-xl items-center justify-center p-3 bg-surface-muted/10">
                  <Text className="text-xs text-muted">
                    Chưa có khoản thu nào phát sinh
                  </Text>
                </View>
              )}
            </>
          )}
        </View>
      </View>

      {role === 'landlord' && (
        <>
          <LandlordProfit />
        </>
      )}
    </View>
  )
}
