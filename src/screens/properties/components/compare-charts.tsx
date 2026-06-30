import React, { useMemo } from 'react'
import { View } from 'react-native'
import type { PropertyDetail } from '@/domain/types'
import {
  ComparePriceBarChart,
  CompareAreaBarChart,
  CompareUnitPriceBarChart,
  CompareDonutCharts,
  CompareAreaChart,
  CompareAiAdvice,
} from './compare-charts-sub'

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
      <ComparePriceBarChart
        safeProperties={safeProperties}
        getColor={getColor}
      />
      <CompareAreaBarChart
        safeProperties={safeProperties}
        getColor={getColor}
      />
      <CompareUnitPriceBarChart
        safeProperties={safeProperties}
        getColor={getColor}
        formatVND={formatVND}
      />
      <CompareDonutCharts
        donutRentData={donutRentData}
        donutAreaData={donutAreaData}
      />
      <CompareAreaChart areaChartData={areaChartData} />
      {aiAdvice && <CompareAiAdvice aiAdvice={aiAdvice} />}
    </View>
  )
}
