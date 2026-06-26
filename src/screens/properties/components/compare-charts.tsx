import React, { useMemo } from 'react'
import { View, Text } from 'react-native'
import Svg, {
  Circle,
  Polygon,
  Polyline,
  Line,
  Text as SvgText,
  G,
} from 'react-native-svg'
import { Ionicons } from '@expo/vector-icons'
import type { PropertyDetail } from '@/domain/types'
import { formatMonthlyRent } from '@/shared/lib/format'

const formatVND = (num: number): string => {
  const val = Number(num)
  if (isNaN(val) || !isFinite(val)) return '0'
  return Math.round(val)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

interface CompareChartsProps {
  compareProperties: PropertyDetail[]
  getColor: (idx: number) => {
    text: string
    border: string
    fill: string
    name: string
  }
  getUnitPrice: (item: PropertyDetail) => number
  getTrustScore: (item: PropertyDetail) => number
}

export function CompareCharts({
  compareProperties,
  getColor,
  getUnitPrice,
  getTrustScore,
}: CompareChartsProps): React.ReactElement | null {
  // Centralized data sanitizer to prevent any undefined or NaN values from breaking styles or SVGs
  const safeProperties = useMemo(() => {
    return compareProperties.map((p, idx) => {
      const priceMonthly = Number(p.priceMonthly) || 0
      const area = Number(p.area) || 0
      const unitPrice = Number(getUnitPrice(p)) || 0
      const trustScore = Number(getTrustScore(p)) || 75
      const title = p.title || `Căn hộ ${idx + 1}`
      const projectName = p.projectName || p.title || `Dự án ${idx + 1}`
      const id = p.id || `prop-${idx}`
      return {
        id,
        title,
        projectName,
        priceMonthly,
        area,
        unitPrice,
        trustScore,
        raw: p,
      }
    })
  }, [compareProperties, getUnitPrice, getTrustScore])

  // Recommendations data
  const aiAdvice = useMemo(() => {
    if (safeProperties.length < 2) return null
    const cheapest = [...safeProperties].sort(
      (a, b) => a.priceMonthly - b.priceMonthly
    )[0]
    const largest = [...safeProperties].sort((a, b) => b.area - a.area)[0]
    const bestValue = [...safeProperties].sort(
      (a, b) => a.unitPrice - b.unitPrice
    )[0]
    const mostTrusted = [...safeProperties].sort(
      (a, b) => b.trustScore - a.trustScore
    )[0]
    if (!cheapest || !largest || !bestValue || !mostTrusted) return null
    return { cheapest, largest, bestValue, mostTrusted }
  }, [safeProperties])

  // Donut chart calculations
  const donutRentData = useMemo(() => {
    const total = safeProperties.reduce((sum, a) => sum + a.priceMonthly, 0)
    let cumulativePct = 0
    return safeProperties.map((a, idx) => {
      const val = a.priceMonthly
      const pct = total > 0 ? val / total : 0
      const startAngle = -90 + cumulativePct * 360
      cumulativePct += pct
      // Use string space format for strokeDasharray to ensure compatibility with react-native-svg on both platforms
      const strokeDash = `${(pct * 188.4).toFixed(2)} 188.4`
      return {
        title: a.projectName,
        val: `${val} Tr`,
        pctText: `${Math.round(pct * 100)}%`,
        strokeDash,
        startAngle,
        pct,
        color: getColor(idx),
      }
    })
  }, [safeProperties, getColor])

  const donutAreaData = useMemo(() => {
    const total = safeProperties.reduce((sum, a) => sum + a.area, 0)
    let cumulativePct = 0
    return safeProperties.map((a, idx) => {
      const val = a.area
      const pct = total > 0 ? val / total : 0
      const startAngle = -90 + cumulativePct * 360
      cumulativePct += pct
      // Use string space format for strokeDasharray to ensure compatibility with react-native-svg on both platforms
      const strokeDash = `${(pct * 188.4).toFixed(2)} 188.4`
      return {
        title: a.projectName,
        val: `${val} m²`,
        pctText: `${Math.round(pct * 100)}%`,
        strokeDash,
        startAngle,
        pct,
        color: getColor(idx),
      }
    })
  }, [safeProperties, getColor])

  // Multi-dimensional Area chart data
  const areaChartData = useMemo(() => {
    const prices = safeProperties.map(p => p.priceMonthly)
    const minPrice = prices.length ? Math.min(...prices) : 0
    const maxPrice = prices.length ? Math.max(...prices) : 0
    const getPriceScore = (p: number): number => {
      if (maxPrice === minPrice) return 80
      const diff = maxPrice - minPrice
      return 30 + 70 * (1 - (p - minPrice) / (diff || 1))
    }

    const areas = safeProperties.map(p => p.area)
    const minArea = areas.length ? Math.min(...areas) : 0
    const maxArea = areas.length ? Math.max(...areas) : 0
    const getAreaScore = (a: number): number => {
      if (maxArea === minArea) return 80
      const diff = maxArea - minArea
      return 30 + 70 * ((a - minArea) / (diff || 1))
    }

    const uPrices = safeProperties.map(p => p.unitPrice)
    const minUP = uPrices.length ? Math.min(...uPrices) : 0
    const maxUP = uPrices.length ? Math.max(...uPrices) : 0
    const getValueScore = (up: number): number => {
      if (maxUP === minUP) return 80
      const diff = maxUP - minUP
      return 30 + 70 * (1 - (up - minUP) / (diff || 1))
    }

    const getScoreY = (score: number): number => {
      const s = Number(score)
      if (isNaN(s) || !isFinite(s)) return 110
      return 110 - (s / 100) * 80
    }

    return safeProperties.map((apt, idx) => {
      const pScore = getPriceScore(apt.priceMonthly)
      const aScore = getAreaScore(apt.area)
      const vScore = getValueScore(apt.unitPrice)
      const tScore = apt.trustScore

      const y0 = getScoreY(pScore)
      const y1 = getScoreY(aScore)
      const y2 = getScoreY(vScore)
      const y3 = getScoreY(tScore)

      const color = getColor(idx)

      return {
        title: apt.projectName,
        color,
        polygonPoints: `30,120 30,${y0} 100,${y1} 170,${y2} 240,${y3} 240,120`,
        linePoints: `30,${y0} 100,${y1} 170,${y2} 240,${y3}`,
        dots: [
          { x: 30, y: y0, val: `${apt.priceMonthly}T` },
          { x: 100, y: y1, val: `${apt.area}m` },
          { x: 170, y: y2, val: `${Math.round(apt.unitPrice / 1000)}k` },
          { x: 240, y: y3, val: `${tScore}%` },
        ],
      }
    })
  }, [safeProperties, getColor])

  return (
    <View className="space-y-5">
      {/* 1. Bar Chart: Rent Price */}
      <View className="bg-surface-muted p-4 rounded-2xl border border-border space-y-3">
        <Text className="font-display font-bold text-xs text-fg">
          Giá Thuê Hàng Tháng (Triệu đ)
        </Text>
        {safeProperties.map((item, idx) => {
          const maxVal = Math.max(...safeProperties.map(p => p.priceMonthly))
          const pctVal = maxVal > 0 ? (item.priceMonthly / maxVal) * 100 : 50
          const pct =
            isNaN(pctVal) || !isFinite(pctVal)
              ? 50
              : Math.min(100, Math.max(0, pctVal))
          const color = getColor(idx)
          return (
            <View key={item.id} className="space-y-1">
              <Text
                numberOfLines={1}
                className="font-body text-[10px] text-muted"
              >
                {item.title}
              </Text>
              <View className="flex-row items-center gap-2">
                <View className="flex-1 bg-border rounded-full h-5 overflow-hidden">
                  <View
                    className="h-full rounded-full justify-center items-end pr-2"
                    style={{ width: `${pct}%`, backgroundColor: color.fill }}
                  >
                    {pct >= 25 && (
                      <Text className="font-display font-bold text-[8.5px] text-white">
                        {item.priceMonthly} Tr
                      </Text>
                    )}
                  </View>
                </View>
                <Text className="font-display font-bold text-[10px] text-primary">
                  {item.priceMonthly} Tr
                </Text>
              </View>
            </View>
          )
        })}
      </View>

      {/* 2. Bar Chart: Area */}
      <View className="bg-surface-muted p-4 rounded-2xl border border-border space-y-3">
        <Text className="font-display font-bold text-xs text-fg">
          Diện Tích Sử Dụng (m²)
        </Text>
        {safeProperties.map((item, idx) => {
          const maxVal = Math.max(...safeProperties.map(p => p.area))
          const pctVal = maxVal > 0 ? (item.area / maxVal) * 100 : 50
          const pct =
            isNaN(pctVal) || !isFinite(pctVal)
              ? 50
              : Math.min(100, Math.max(0, pctVal))
          const color = getColor(idx)
          return (
            <View key={item.id} className="space-y-1">
              <Text
                numberOfLines={1}
                className="font-body text-[10px] text-muted"
              >
                {item.title}
              </Text>
              <View className="flex-row items-center gap-2">
                <View className="flex-1 bg-border rounded-full h-5 overflow-hidden">
                  <View
                    className="h-full rounded-full justify-center items-end pr-2"
                    style={{ width: `${pct}%`, backgroundColor: color.fill }}
                  >
                    {pct >= 25 && (
                      <Text className="font-display font-bold text-[8.5px] text-white">
                        {item.area} m²
                      </Text>
                    )}
                  </View>
                </View>
                <Text className="font-display font-bold text-[10px] text-fg">
                  {item.area} m²
                </Text>
              </View>
            </View>
          )
        })}
      </View>

      {/* 2.5. Bar Chart: Unit Price */}
      <View className="bg-surface-muted p-4 rounded-2xl border border-border space-y-3">
        <Text className="font-display font-bold text-xs text-fg">
          Đơn Giá Thuê / m² (Nghìn đ/m²)
        </Text>
        {safeProperties.map((item, idx) => {
          const uPrices = safeProperties.map(p => p.unitPrice)
          const maxVal = Math.max(...uPrices)
          const pctVal = maxVal > 0 ? (item.unitPrice / maxVal) * 100 : 50
          const pct =
            isNaN(pctVal) || !isFinite(pctVal)
              ? 50
              : Math.min(100, Math.max(0, pctVal))
          const color = getColor(idx)
          return (
            <View key={item.id} className="space-y-1">
              <Text
                numberOfLines={1}
                className="font-body text-[10px] text-muted"
              >
                {item.projectName}
              </Text>
              <View className="flex-row items-center gap-2">
                <View className="flex-1 bg-border rounded-full h-5 overflow-hidden">
                  <View
                    className="h-full rounded-full justify-center items-end pr-2"
                    style={{ width: `${pct}%`, backgroundColor: color.fill }}
                  >
                    {pct >= 25 && (
                      <Text className="font-display font-bold text-[8.5px] text-white">
                        {Math.round(item.unitPrice / 1000)}k
                      </Text>
                    )}
                  </View>
                </View>
                <Text className="font-display font-bold text-[10px] text-fg">
                  {formatVND(item.unitPrice)} đ/m²
                </Text>
              </View>
            </View>
          )
        })}
      </View>

      {/* 3. Donut Charts */}
      <View className="bg-surface-muted p-4 rounded-2xl border border-border space-y-4">
        <Text className="font-display font-bold text-xs text-fg">
          Tỷ Trọng Chi Phí Thuê & Diện Tích
        </Text>
        <View className="flex-row justify-around items-center">
          <View className="items-center">
            <Svg width={80} height={80} viewBox="0 0 80 80">
              <Circle
                cx={40}
                cy={40}
                r={30}
                fill="transparent"
                stroke="#E2E8F0"
                strokeWidth={8}
              />
              {donutRentData.map((item, idx) => {
                if (item.pct <= 0) return null
                return (
                  <Circle
                    key={idx}
                    cx={40}
                    cy={40}
                    r={30}
                    fill="transparent"
                    stroke={item.color.fill}
                    strokeWidth={9}
                    strokeDasharray={item.strokeDash}
                    strokeDashoffset={0}
                    transform={`rotate(${item.startAngle}, 40, 40)`}
                  />
                )
              })}
            </Svg>
            <Text className="font-body text-[9px] text-muted mt-1.5 font-bold">
              Tỷ trọng Giá
            </Text>
          </View>

          <View className="items-center">
            <Svg width={80} height={80} viewBox="0 0 80 80">
              <Circle
                cx={40}
                cy={40}
                r={30}
                fill="transparent"
                stroke="#E2E8F0"
                strokeWidth={8}
              />
              {donutAreaData.map((item, idx) => {
                if (item.pct <= 0) return null
                return (
                  <Circle
                    key={idx}
                    cx={40}
                    cy={40}
                    r={30}
                    fill="transparent"
                    stroke={item.color.fill}
                    strokeWidth={9}
                    strokeDasharray={item.strokeDash}
                    strokeDashoffset={0}
                    transform={`rotate(${item.startAngle}, 40, 40)`}
                  />
                )
              })}
            </Svg>
            <Text className="font-body text-[9px] text-muted mt-1.5 font-bold">
              Tỷ trọng Diện tích
            </Text>
          </View>
        </View>
        <View className="space-y-1 mt-2 border-t border-border pt-2">
          {donutRentData.map((item, idx) => (
            <View key={idx} className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5 max-w-[150px]">
                <View
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: item.color.fill }}
                />
                <Text
                  numberOfLines={1}
                  className="font-body text-[9.5px] text-fg truncate"
                >
                  {item.title}
                </Text>
              </View>
              <Text className="font-display text-[9.5px] text-muted font-extrabold">
                {item.val} ({item.pctText})
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* 4. Area Chart */}
      <View className="bg-surface-muted p-4 rounded-2xl border border-border space-y-3">
        <Text className="font-display font-bold text-xs text-fg">
          Biểu Đồ Miền Tương Quan Chỉ Số
        </Text>
        <Text className="font-body text-[10px] text-muted leading-relaxed -mt-1">
          Chuẩn hoá 4 tiêu chí đánh giá thành thang điểm 0–100. Đường nào nằm
          càng cao ở một trục nghĩa là căn hộ đó càng vượt trội ở tiêu chí tương
          ứng.
        </Text>
        <View className="bg-surface p-2 rounded-xl border border-border">
          <Svg width="280" height="140" viewBox="0 0 280 140">
            {[20, 50, 80, 110].map((y, i) => (
              <Line
                key={i}
                x1="20"
                y1={y}
                x2="260"
                y2={y}
                stroke="#F1F5F9"
                strokeWidth="1"
              />
            ))}
            {[30, 100, 170, 240].map((x, i) => (
              <Line
                key={i}
                x1={x}
                y1="20"
                x2={x}
                y2="120"
                stroke="#F1F5F9"
                strokeWidth="1"
              />
            ))}
            {areaChartData.map((item, idx) => (
              <G key={idx}>
                <Polygon
                  points={item.polygonPoints}
                  fill={item.color.fill}
                  fillOpacity={0.15}
                />
                <Polyline
                  points={item.linePoints}
                  fill="none"
                  stroke={item.color.fill}
                  strokeWidth="2"
                />
                {item.dots.map((dot, dIdx) => (
                  <G key={dIdx}>
                    <Circle
                      cx={dot.x}
                      cy={dot.y}
                      r="3.5"
                      fill={item.color.fill}
                      stroke="#FFF"
                      strokeWidth="1"
                    />
                    <SvgText
                      x={dot.x}
                      y={dot.y - 5}
                      textAnchor="middle"
                      fontSize="6.5"
                      fontWeight="bold"
                      fill="#2B211E"
                    >
                      {dot.val}
                    </SvgText>
                  </G>
                ))}
              </G>
            ))}
            {[
              { label: 'Giá rẻ', x: 30 },
              { label: 'Rộng', x: 100 },
              { label: 'Đáng tiền', x: 170 },
              { label: 'Tin cậy', x: 240 },
            ].map((col, i) => (
              <SvgText
                key={i}
                x={col.x}
                y={134}
                textAnchor="middle"
                fontSize="7.5"
                fontWeight="bold"
                fill="#8E7A6E"
              >
                {col.label.toUpperCase()}
              </SvgText>
            ))}
          </Svg>
        </View>

        {/* Metric Descriptions */}
        <View className="border-t border-border/50 pt-3 space-y-2">
          <View className="flex-row gap-2">
            <View className="flex-1 space-y-0.5">
              <Text className="font-display font-bold text-[9px] text-emerald-600 uppercase">
                ● Giá rẻ nhất
              </Text>
              <Text className="font-body text-[9px] text-muted leading-snug">
                Giá thuê/tháng (Tr). Cao = thuê rẻ hơn.
              </Text>
            </View>
            <View className="flex-1 space-y-0.5">
              <Text className="font-display font-bold text-[9px] text-blue-600 uppercase">
                ● Rộng nhất
              </Text>
              <Text className="font-body text-[9px] text-muted leading-snug">
                Diện tích sử dụng (m²). Cao = rộng hơn.
              </Text>
            </View>
          </View>
          <View className="flex-row gap-2">
            <View className="flex-1 space-y-0.5">
              <Text className="font-display font-bold text-[9px] text-amber-600 uppercase">
                ● Đáng tiền
              </Text>
              <Text className="font-body text-[9px] text-muted leading-snug">
                Đơn giá/m² (đ/m²). Cao = hiệu quả kinh tế hơn.
              </Text>
            </View>
            <View className="flex-1 space-y-0.5">
              <Text className="font-display font-bold text-[9px] text-indigo-600 uppercase">
                ● Tin cậy
              </Text>
              <Text className="font-body text-[9px] text-muted leading-snug">
                Xác minh Blockchain (%). Cao = pháp lý minh bạch.
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Recommendations Panel */}
      {aiAdvice && (
        <View className="bg-primary/5 border border-primary/20 p-4 rounded-2xl space-y-3">
          <View className="flex-row items-center gap-2 border-b border-primary/10 pb-2">
            <Ionicons name="sparkles" size={16} color="#C65A3A" />
            <Text className="font-display font-bold text-xs text-fg">
              Khuyến Nghị Tối Ưu Tự Động
            </Text>
          </View>

          <View className="space-y-2.5">
            <View className="bg-surface p-2.5 rounded-xl border border-border">
              <View className="flex-row items-center gap-1">
                <Ionicons name="cash-outline" size={11} color="#10B981" />
                <Text className="font-display font-bold text-[10px] text-emerald-600 uppercase">
                  Tối ưu giá nhất
                </Text>
              </View>
              <Text
                numberOfLines={1}
                className="font-semibold text-[10px] text-fg mt-0.5"
              >
                {aiAdvice.cheapest.title}
              </Text>
              <Text className="font-body text-[9.5px] text-muted mt-0.5">
                Tiết kiệm chi phí với giá thuê rẻ nhất{' '}
                {formatMonthlyRent(aiAdvice.cheapest.priceMonthly)}.
              </Text>
            </View>

            <View className="bg-surface p-2.5 rounded-xl border border-border">
              <View className="flex-row items-center gap-1">
                <Ionicons name="resize-outline" size={11} color="#2563EB" />
                <Text className="font-display font-bold text-[10px] text-blue-600 uppercase">
                  Rộng rãi nhất
                </Text>
              </View>
              <Text
                numberOfLines={1}
                className="font-semibold text-[10px] text-fg mt-0.5"
              >
                {aiAdvice.largest.title}
              </Text>
              <Text className="font-body text-[9.5px] text-muted mt-0.5">
                Không gian tối đa với diện tích {aiAdvice.largest.area} m².
              </Text>
            </View>

            <View className="bg-surface p-2.5 rounded-xl border border-border">
              <View className="flex-row items-center gap-1">
                <Ionicons
                  name="stats-chart-outline"
                  size={11}
                  color="#D97706"
                />
                <Text className="font-display font-bold text-[10px] text-amber-600 uppercase">
                  Hiệu quả kinh tế tốt nhất
                </Text>
              </View>
              <Text
                numberOfLines={1}
                className="font-semibold text-[10px] text-fg mt-0.5"
              >
                {aiAdvice.bestValue.title}
              </Text>
              <Text className="font-body text-[9.5px] text-muted mt-0.5">
                Đơn giá/m² tối ưu chi phí sử dụng dòng tiền.
              </Text>
            </View>

            <View className="bg-surface p-2.5 rounded-xl border border-border">
              <View className="flex-row items-center gap-1">
                <Ionicons
                  name="shield-checkmark-outline"
                  size={11}
                  color="#4F46E5"
                />
                <Text className="font-display font-bold text-[10px] text-indigo-600 uppercase">
                  Pháp lý & An tâm
                </Text>
              </View>
              <Text
                numberOfLines={1}
                className="font-semibold text-[10px] text-fg mt-0.5"
              >
                {aiAdvice.mostTrusted.title}
              </Text>
              <Text className="font-body text-[9.5px] text-muted mt-0.5">
                Hợp đồng số hóa & xác minh Blockchain an toàn 98%.
              </Text>
            </View>
          </View>

          <View className="bg-surface/60 p-3 rounded-xl border border-border/80 text-[10px] space-y-1.5 mt-2">
            <View className="flex-row items-center gap-1">
              <Ionicons
                name="information-circle-outline"
                size={12}
                color="#475569"
              />
              <Text className="font-bold text-[9px] text-muted uppercase">
                Phân tích tổng quan:
              </Text>
            </View>
            <Text className="font-body text-fg/90 leading-relaxed text-[9.5px]">
              {`Nếu ưu tiên về giá cả hàng tháng, hãy chọn căn hộ tại ${aiAdvice.cheapest.projectName || aiAdvice.cheapest.raw.location}. Nếu không gian sống rộng lớn cho gia đình là ưu tiên hàng đầu, hãy chọn căn hộ ${aiAdvice.largest.title}. Lựa chọn ${aiAdvice.bestValue.title} tối ưu kinh tế trên m², trong khi ${aiAdvice.mostTrusted.title} đem lại sự an toàn tuyệt đối với xác thực Blockchain.`}
            </Text>
          </View>
        </View>
      )}
    </View>
  )
}
