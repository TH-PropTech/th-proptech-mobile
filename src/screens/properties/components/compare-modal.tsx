import React, { useState, useMemo } from 'react'
import { View, Text, Pressable, ScrollView, Modal } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { PropertyDetail } from '@/domain/types'
import { formatMonthlyRent } from '@/shared/lib/format'
import { CompareCharts } from './compare-charts'

interface CompareModalProps {
  visible: boolean
  onClose: () => void
  compareProperties: PropertyDetail[]
}

const itemColors = [
  {
    text: 'text-primary',
    border: 'border-t-primary',
    fill: '#C65A3A',
    name: 'Cam',
  },
  {
    text: 'text-blue-500',
    border: 'border-t-blue-500',
    fill: '#3B82F6',
    name: 'Xanh',
  },
  {
    text: 'text-emerald-500',
    border: 'border-t-emerald-500',
    fill: '#10B981',
    name: 'Lá',
  },
  {
    text: 'text-amber-500',
    border: 'border-t-amber-500',
    fill: '#F59E0B',
    name: 'Vàng',
  },
]

export function CompareModal({
  visible,
  onClose,
  compareProperties,
}: CompareModalProps): React.ReactElement | null {
  const [tab, setTab] = useState<'matrix' | 'charts'>('matrix')

  const getUnitPrice = (item: PropertyDetail) => {
    return (item.priceMonthly * 1000000) / (item.area || 1)
  }

  const getTrustScore = (item: PropertyDetail) => {
    return item.verified ? 98 : 75
  }

  const getColor = (
    idx: number
  ): { text: string; border: string; fill: string; name: string } => {
    return itemColors[idx % itemColors.length] ?? itemColors[0]!
  }

  // Comparison criteria definition
  const criteriaList = useMemo(
    () => [
      {
        key: 'price',
        label: 'Giá thuê',
        getValue: (item: PropertyDetail) =>
          formatMonthlyRent(item.priceMonthly),
        isWinner: (item: PropertyDetail) =>
          item.priceMonthly ===
          Math.min(...compareProperties.map(p => p.priceMonthly)),
        winnerText: 'Tốt nhất',
        getAnalysis: (items: PropertyDetail[]) => {
          const prices = items.map(p => p.priceMonthly)
          const cheapest = items.find(
            p => p.priceMonthly === Math.min(...prices)
          )
          const expensive = items.find(
            p => p.priceMonthly === Math.max(...prices)
          )
          if (cheapest && expensive && cheapest.id !== expensive.id) {
            return `Căn "${cheapest.projectName || cheapest.title}" tiết kiệm hơn "${expensive.projectName || expensive.title}" ${expensive.priceMonthly - cheapest.priceMonthly} Tr/tháng.`
          }
          return 'Mức giá tương đồng nhau.'
        },
      },
      {
        key: 'area',
        label: 'Diện tích',
        getValue: (item: PropertyDetail) => `${item.area} m²`,
        isWinner: (item: PropertyDetail) =>
          item.area === Math.max(...compareProperties.map(p => p.area)),
        winnerText: 'Rộng nhất',
        getAnalysis: (items: PropertyDetail[]) => {
          const areas = items.map(p => p.area)
          const largest = items.find(p => p.area === Math.max(...areas))
          const smallest = items.find(p => p.area === Math.min(...areas))
          if (largest && smallest && largest.id !== smallest.id) {
            return `Căn "${largest.projectName || largest.title}" rộng hơn căn nhỏ nhất ${largest.area - smallest.area} m².`
          }
          return 'Không gian sử dụng tương đương.'
        },
      },
      {
        key: 'unitPrice',
        label: 'Đơn giá / m²',
        getValue: (item: PropertyDetail) =>
          new Intl.NumberFormat('vi-VN').format(
            Math.round(getUnitPrice(item))
          ) + ' đ/m²',
        isWinner: (item: PropertyDetail) => {
          const uPrices = compareProperties.map(getUnitPrice)
          return getUnitPrice(item) === Math.min(...uPrices)
        },
        winnerText: 'Tối ưu nhất',
        getAnalysis: (items: PropertyDetail[]) => {
          const uPrices = items.map(getUnitPrice)
          const best = items.find(p => getUnitPrice(p) === Math.min(...uPrices))
          if (best) {
            return `Căn "${best.projectName || best.title}" tối ưu dòng tiền/m² tốt nhất.`
          }
          return 'Hiệu quả kinh tế ngang nhau.'
        },
      },
      {
        key: 'bedrooms',
        label: 'Phòng ngủ',
        getValue: (item: PropertyDetail) => `${item.bedrooms} PN`,
        getAnalysis: (items: PropertyDetail[]) => {
          const max = Math.max(...items.map(p => p.bedrooms))
          const best = items.find(p => p.bedrooms === max)
          if (best && max > 0) {
            return `Căn "${best.projectName || best.title}" có phòng ngủ nhiều nhất (${max} PN).`
          }
          return 'Phòng ngủ tương đồng.'
        },
      },
      {
        key: 'bathrooms',
        label: 'Phòng tắm',
        getValue: (item: PropertyDetail) => `${item.bathrooms} WC`,
        getAnalysis: (items: PropertyDetail[]) => {
          const max = Math.max(...items.map(p => p.bathrooms))
          const best = items.find(p => p.bathrooms === max)
          if (best && max > 0) {
            return `Căn "${best.projectName || best.title}" có phòng tắm nhiều nhất (${max} WC).`
          }
          return 'Số phòng tắm bằng nhau.'
        },
      },
      {
        key: 'blockchain',
        label: 'Độ tin cậy',
        getValue: (item: PropertyDetail) =>
          item.verified ? '98% (Ký số)' : '75% (Cơ bản)',
        isWinner: (item: PropertyDetail) =>
          getTrustScore(item) ===
          Math.max(...compareProperties.map(getTrustScore)),
        winnerText: 'Uy tín nhất',
        getAnalysis: (items: PropertyDetail[]) => {
          const verified = items.filter(p => p.verified)
          if (verified.length === items.length)
            return 'Tất cả căn hộ đã xác thực an toàn.'
          if (verified.length > 0)
            return `Nên chọn ${verified.map(v => `"${v.projectName || v.title}"`).join(', ')} đã qua kiểm chứng Blockchain.`
          return 'Các căn chưa được xác thực Blockchain.'
        },
      },
      {
        key: 'amenities',
        label: 'Tiện ích',
        getValue: (item: PropertyDetail) => {
          const list = item.amenities || []
          if (list.length === 0) return 'Chưa rõ'
          return list
            .map(a =>
              a === 'pool'
                ? 'Hồ bơi'
                : a === 'gym'
                  ? 'Phòng gym'
                  : a === 'parking'
                    ? 'Đỗ xe'
                    : a === 'elevator'
                      ? 'Thang máy'
                      : a === 'security'
                        ? 'Bảo vệ'
                        : a === 'pets'
                          ? 'Thú cưng'
                          : a === 'park'
                            ? 'Công viên'
                            : a
            )
            .join(', ')
        },
        getAnalysis: (items: PropertyDetail[]) => {
          const counts = items.map(a => a.amenities?.length || 0)
          const maxVal = Math.max(...counts)
          if (maxVal === 0) return 'Không có thông tin tiện ích.'
          const best = items.find(p => (p.amenities?.length || 0) === maxVal)
          if (best) {
            return `Căn "${best.projectName || best.title}" có nhiều tiện ích nhất (${maxVal}).`
          }
          return 'Tiện ích tương đương.'
        },
      },
      {
        key: 'projectName',
        label: 'Dự án',
        getValue: (item: PropertyDetail) => item.projectName || 'Cá nhân',
      },
      {
        key: 'direction',
        label: 'Hướng BC',
        getValue: (item: PropertyDetail) =>
          item.balconyDirection || item.direction || 'Chưa rõ',
      },
      {
        key: 'furniture',
        label: 'Nội thất',
        getValue: (item: PropertyDetail) => item.furniture || 'Cơ bản',
      },
      {
        key: 'moveIn',
        label: 'Dọn vào',
        getValue: (item: PropertyDetail) => item.moveInTime || 'Sớm nhất',
      },
      {
        key: 'location',
        label: 'Địa chỉ',
        getValue: (item: PropertyDetail) => item.location,
      },
    ],
    [compareProperties]
  )

  if (!visible) return null

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-surface rounded-t-[32px] h-[85vh] p-5 shadow-2xl border-t border-border flex flex-col justify-between">
          {/* Header */}
          <View className="flex-row justify-between items-center border-b border-border pb-3 mb-3">
            <View className="flex-row items-center gap-2">
              <Ionicons name="scale-outline" size={18} color="#C65A3A" />
              <Text className="font-display font-extrabold text-sm text-fg">
                So Sánh Căn Hộ
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="p-1 rounded-full bg-slate-100 active:bg-slate-200"
            >
              <Ionicons name="close" size={18} color="#2B211E" />
            </Pressable>
          </View>

          {/* Tab Selection */}
          <View className="flex-row bg-slate-100 p-1 rounded-xl mb-4 border border-border w-fit self-center">
            <Pressable
              onPress={() => setTab('matrix')}
              className={`px-4 py-2 rounded-lg ${tab === 'matrix' ? 'bg-white shadow-sm' : ''}`}
            >
              <Text
                className={`font-display font-bold text-[11px] ${tab === 'matrix' ? 'text-primary' : 'text-muted'}`}
              >
                Thông số chi tiết
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab('charts')}
              className={`px-4 py-2 rounded-lg ${tab === 'charts' ? 'bg-white shadow-sm' : ''}`}
            >
              <Text
                className={`font-display font-bold text-[11px] ${tab === 'charts' ? 'text-primary' : 'text-muted'}`}
              >
                Biểu đồ & Khuyến nghị
              </Text>
            </Pressable>
          </View>

          {/* Tab Content */}
          <View className="flex-1">
            {tab === 'matrix' ? (
              <View className="flex-row flex-1">
                {/* Labels Column */}
                <View className="w-24 border-r border-border pr-2 bg-surface">
                  <View className="h-14 justify-center border-b border-border">
                    <Text className="font-bold text-[9px] text-muted uppercase">
                      Thông số
                    </Text>
                  </View>
                  {criteriaList.map(crit => (
                    <View
                      key={crit.key}
                      className="h-16 justify-center border-b border-border/40"
                    >
                      <Text className="font-semibold text-[11px] text-muted">
                        {crit.label}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Properties Values Columns */}
                <ScrollView
                  horizontal={true}
                  showsHorizontalScrollIndicator={false}
                  className="flex-1"
                >
                  <View className="flex-row">
                    {compareProperties.map((item, index) => {
                      const color = getColor(index)
                      return (
                        <View
                          key={item.id}
                          className="w-40 border-r border-border/30 px-3"
                        >
                          {/* Header Item */}
                          <View
                            className={`h-14 border-t-2 ${color.border} justify-center border-b border-border bg-surface-muted/50 px-2 rounded-t-lg`}
                          >
                            <Text
                              numberOfLines={1}
                              className="font-display font-extrabold text-[10px] text-fg"
                            >
                              {item.title}
                            </Text>
                            <Text
                              className={`font-body text-[9px] font-bold ${color.text}`}
                            >
                              Cột {color.name}
                            </Text>
                          </View>

                          {/* Values */}
                          {criteriaList.map(crit => {
                            const val = crit.getValue(item)
                            const isWin = crit.isWinner
                              ? crit.isWinner(item)
                              : false
                            return (
                              <View
                                key={crit.key}
                                className={`h-16 justify-center border-b border-border/40 px-2 ${isWin ? 'bg-emerald-500/5' : ''}`}
                              >
                                <View className="flex-row items-center flex-wrap gap-1">
                                  {isWin && (
                                    <Ionicons
                                      name="ribbon-outline"
                                      size={10}
                                      color="#10B981"
                                    />
                                  )}
                                  <Text
                                    numberOfLines={2}
                                    className={`text-[10.5px] leading-relaxed ${isWin ? 'font-bold text-emerald-600' : 'text-fg'}`}
                                  >
                                    {val}
                                  </Text>
                                </View>
                              </View>
                            )
                          })}
                        </View>
                      )
                    })}

                    {/* Analysis Column */}
                    <View className="w-56 bg-slate-50/50 dark:bg-surface-muted/30 px-3 border-l border-border">
                      <View className="h-14 justify-center border-b border-border bg-slate-100/50 px-2 rounded-t-lg">
                        <Text className="font-display font-extrabold text-[10px] text-fg uppercase">
                          Đánh giá đối chiếu
                        </Text>
                        <Text className="font-body text-[9px] font-bold text-muted">
                          Phân tích tự động
                        </Text>
                      </View>

                      {criteriaList.map(crit => {
                        const analysis = crit.getAnalysis
                          ? crit.getAnalysis(compareProperties)
                          : 'Chưa có phân tích.'
                        return (
                          <View
                            key={crit.key}
                            className="h-16 justify-center border-b border-border/40 px-2"
                          >
                            <Text
                              numberOfLines={3}
                              className="text-[9.5px] leading-relaxed text-muted font-medium"
                            >
                              {analysis}
                            </Text>
                          </View>
                        )
                      })}
                    </View>
                  </View>
                </ScrollView>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                <CompareCharts
                  compareProperties={compareProperties}
                  getColor={getColor}
                  getUnitPrice={getUnitPrice}
                  getTrustScore={getTrustScore}
                />
              </ScrollView>
            )}
          </View>

          {/* Footer */}
          <View className="border-t border-border pt-3 mt-2">
            <Pressable
              onPress={onClose}
              className="w-full bg-surface-muted border border-border rounded-full py-3 items-center active:bg-border/60"
            >
              <Text className="font-display font-bold text-xs text-fg">
                Đóng
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}
